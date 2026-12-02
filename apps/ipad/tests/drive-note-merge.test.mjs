import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const reader = readFileSync(new URL('../../../reading.js', import.meta.url), 'utf8');
const helpers = reader.slice(reader.indexOf('  var typedNoteWriter;'), reader.indexOf('  function mergeHighlightMap('));
const mergeState = reader.slice(reader.indexOf('  function mergeState(inc)'), reader.indexOf('  var syncDecryptBlocked'));
const copy = value => JSON.parse(JSON.stringify(value));
const paper = () => ({id:'example',kind:'text',updatedAt:10,notes:{},readerNotes:{},pageNotes:{}});
const scopes = ['notes','readerNotes','pageNotes'];

function device(name) {
  const state = {chapters:[]};
  const noop = () => false;
  const context = vm.createContext({
    state, now:()=>1, currentId:null, window:{}, normalize:ch=>ch,
    find:id=>state.chapters.find(ch=>ch.id===id), mergePdfInk:noop,
    reviewStateStamp:()=>0, newerPdfPosition:noop, mergeStampedFields:noop,
    migrateReviewWorkspaceLabels:noop, duplicateGroups:()=>[]
  });
  vm.runInContext(helpers + mergeState, context);
  context.typedNoteWriter = name;
  return {
    edit:context.writeTypedNote,
    merge(first, second) {
      state.chapters=[copy(first)];
      context.mergeState({chapters:[copy(second)]});
      return copy(state.chapters[0]);
    }
  };
}

function noteState(chapter) {
  return Object.fromEntries([...scopes,'noteRevisions'].map(key=>[key,chapter[key]]));
}

test('different pages, a whole-paper note, and both paragraph note scopes survive either timestamp winner', () => {
  const a=device('A'), b=device('B'), left=paper(), right=paper();
  a.edit(left,'notes','2','Original paragraph');
  b.edit(right,'readerNotes','2','Reader paragraph');
  a.edit(left,'pageNotes','document','Summarize the paper');
  a.edit(left,'pageNotes','1','First page');
  b.edit(right,'pageNotes','8','Eighth page');
  left.updatedAt=100;
  const merged=a.merge(left,right);
  assert.deepEqual(merged.pageNotes,{document:'Summarize the paper',1:'First page',8:'Eighth page'});
  assert.deepEqual(merged.notes,{'2':'Original paragraph'});
  assert.deepEqual(merged.readerNotes,{'2':'Reader paragraph'});
  assert.deepEqual(noteState(b.merge(right,left)),noteState(merged));
});

test('same-note edits converge under reordered three-device merges and stale retries', () => {
  const a=device('A'), b=device('B'), c=device('C'), base=paper();
  a.edit(base,'pageNotes','2','Original');
  const left=copy(base), right=copy(base), third=copy(base);
  a.edit(left,'pageNotes','2','First edit'); b.edit(right,'pageNotes','2','Second edit'); c.edit(third,'pageNotes','2','Third edit');
  const merged=a.merge(a.merge(left,right),third);
  const alternate=b.merge(b.merge(third,left),right);
  assert.equal(merged.pageNotes[2],'First edit\n\n— Concurrent edit —\n\nSecond edit\n\n— Concurrent edit —\n\nThird edit');
  assert.deepEqual(noteState(merged),noteState(alternate));
  assert.deepEqual(noteState(a.merge(merged,right)),noteState(merged));
  const resolved=copy(merged);
  c.edit(resolved,'pageNotes','2','Combined conclusion');
  for(const previous of [base,left,right,third,merged]){
    assert.equal(a.merge(resolved,previous).pageNotes[2],'Combined conclusion');
    assert.equal(a.merge(previous,resolved).pageNotes[2],'Combined conclusion');
  }
});

test('deletion suppresses observed versions including legacy notes; genuinely independent edits survive', () => {
  const a=device('A'), b=device('B'), base=paper();
  base.notes['0']='Existing note';
  const removed=copy(base), edited=copy(base);
  a.edit(removed,'notes','0','   '); b.edit(edited,'notes','0','New offline text');
  assert.deepEqual(a.merge(removed,base).notes,{});
  const concurrent=b.merge(edited,removed);
  assert.equal(concurrent.notes['0'],'New offline text');
  b.edit(concurrent,'notes','0','');
  for(const old of [base,edited,removed])assert.deepEqual(b.merge(old,concurrent).notes,{});
  b.edit(concurrent,'notes','0','Restored on purpose');
  assert.equal(a.merge(removed,concurrent).notes['0'],'Restored on purpose');
});

test('a legacy editor retaining unknown metadata can change the raw text while an updated device is editing', () => {
  const a=device('A'), base=paper();
  a.edit(base,'pageNotes','2','Base');
  const newer=copy(base), legacy=copy(base);
  a.edit(newer,'pageNotes','2','New client');legacy.pageNotes[2]='Old client';
  assert.equal(a.merge(legacy,newer).pageNotes[2],'New client\n\n— Concurrent edit —\n\nOld client');
  delete legacy.pageNotes[2];
  assert.equal(a.merge(base,legacy).pageNotes[2],undefined);
});

test('old unversioned notes remain readable, distinct old texts survive, and equal concurrent texts appear only once', () => {
  const a=device('A'),b=device('B'),left=paper(),right=paper();
  left.pageNotes[1]='Apple';right.pageNotes[1]='Banana';
  const mixed=a.merge(left,right);
  assert.equal(mixed.pageNotes[1],'Apple\n\n— Concurrent edit —\n\nBanana');
  assert.deepEqual(noteState(a.merge(mixed,right)),noteState(mixed));
  a.edit(left,'pageNotes','3','Same');b.edit(right,'pageNotes','3','Same');
  assert.equal(a.merge(left,right).pageNotes[3],'Same');
});

test('sequential typing stores one clock entry and one copy of the current note', () => {
  const a=device('A'),ch=paper();
  for(let i=0;i<50;i++)a.edit(ch,'pageNotes','1','Long text '.repeat(50)+i);
  const meta=ch.noteRevisions['pageNotes:1'];
  assert.equal(Object.keys(meta.clock).length,1);
  assert.equal(meta.alternatives,undefined);
  assert.ok(JSON.stringify(meta).length<130);
});

test('a live editor receives merged versions before the next keystroke and keeps the selection in the local version', () => {
  const a=device('A'), b=device('B'), left=paper(), right=paper();
  a.edit(left,'pageNotes','document','Second draft');
  b.edit(right,'pageNotes','document','First draft');
  const merged=a.merge(left,right);
  const pageEditor={value:'Second draft',selectionStart:2,selectionEnd:8,
    setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end;}};
  const paragraphEditor={dataset:{noteScope:'reader',noteArea:'0'},value:'Old paragraph'};
  merged.readerNotes['0']='Revised paragraph';
  let rendered=false;
  const context=vm.createContext({currentId:'example',find:()=>merged,noteKey:()=>'document',
    document:{activeElement:pageEditor},renderNoteIndex:()=>{rendered=true;},
    byId:id=>id==='pageNote'?pageEditor:{querySelectorAll:()=>[paragraphEditor]}});
  const refresh=reader.slice(reader.indexOf('  function refreshSyncedNoteEditors(){'),reader.indexOf('  function noteKey(){'));
  vm.runInContext(refresh,context);
  context.refreshSyncedNoteEditors();
  assert.equal(pageEditor.value,merged.pageNotes.document);
  assert.equal(pageEditor.value.slice(pageEditor.selectionStart,pageEditor.selectionEnd),'cond d');
  assert.equal(paragraphEditor.value,'Revised paragraph');
  assert.equal(rendered,true);
});
