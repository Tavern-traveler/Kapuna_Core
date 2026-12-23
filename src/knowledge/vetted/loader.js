'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const REQUIRED = ['id','topic','title','content','source','jurisdiction','emergencyNumber','disclaimer','verifiedBy','verifiedAt'];
const SOURCE = ['title','publisher','date','url','license'];
const MARK = 'PLACEHOLDER —';
const DEFAULT_DATA_DIRECTORY = path.join(__dirname,'data');
function plain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null); }
function exact(v, keys, label) {
  if (!plain(v)) throw new TypeError(label + ' must be an object');
  const missing = keys.filter(k => !Object.hasOwn(v,k));
  const unknown = Object.keys(v).filter(k => !keys.includes(k));
  if (missing.length) throw new TypeError(label + ' missing required fields: ' + missing.join(', '));
  if (unknown.length) throw new TypeError(label + ' unknown fields: ' + unknown.join(', '));
}
function str(v,label,max=2048) {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw new TypeError(label + ' must be a non-empty bounded string');
}
function isoDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00.000Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === v;
}
function placeholder(v) { return typeof v === 'string' && v.startsWith(MARK); }
function validateRecord(r,label='record') {
  exact(r,REQUIRED,label);
  str(r.id,label+'.id',128); if (!/^[a-z0-9][a-z0-9._-]*$/.test(r.id)) throw new TypeError(label+'.id invalid');
  str(r.topic,label+'.topic',64); if (!/^[a-z0-9][a-z0-9._-]*$/.test(r.topic)) throw new TypeError(label+'.topic invalid');
  str(r.title,label+'.title',200); str(r.content,label+'.content',10000);
  exact(r.source,SOURCE,label+'.source');
  for (const k of SOURCE) str(r.source[k],label+'.source.'+k);
  if (!isoDate(r.source.date) && !placeholder(r.source.date)) throw new TypeError(label+'.source.date must be YYYY-MM-DD or explicit PLACEHOLDER');
  if (!placeholder(r.source.url)) {
    let u; try { u = new URL(r.source.url); } catch { throw new TypeError(label+'.source.url must be HTTPS or explicit PLACEHOLDER'); }
    if (u.protocol !== 'https:') throw new TypeError(label+'.source.url must use HTTPS');
  }
  if (!['RU','international'].includes(r.jurisdiction)) throw new TypeError(label+'.jurisdiction invalid');
  str(r.emergencyNumber,label+'.emergencyNumber',80); str(r.disclaimer,label+'.disclaimer',1000);
  str(r.verifiedBy,label+'.verifiedBy',200);
  if (!isoDate(r.verifiedAt) && !placeholder(r.verifiedAt)) throw new TypeError(label+'.verifiedAt must be YYYY-MM-DD or explicit PLACEHOLDER');
  return Object.freeze({
    id:r.id,topic:r.topic,title:r.title,content:r.content,
    source:Object.freeze(Object.fromEntries(SOURCE.map(k=>[k,r.source[k]]))),
    jurisdiction:r.jurisdiction,emergencyNumber:r.emergencyNumber,disclaimer:r.disclaimer,
    verifiedBy:r.verifiedBy,verifiedAt:r.verifiedAt
  });
}
function isPlaceholderRecord(r) {
  return r.content.includes('PLACEHOLDER') || placeholder(r.verifiedBy) || placeholder(r.verifiedAt) ||
    Object.values(r.source).some(placeholder) || r.emergencyNumber.includes('PLACEHOLDER') || r.disclaimer.includes('PLACEHOLDER');
}
function yamlScalar(raw,n) {
  const v=raw.trim(); if (!v) throw new SyntaxError('empty YAML scalar at line '+n);
  if (v.startsWith('"')) { let x; try{x=JSON.parse(v);}catch{throw new SyntaxError('invalid quoted YAML string at line '+n);} if(typeof x!=='string') throw new SyntaxError('only YAML strings are allowed'); return x; }
  if (v.startsWith("'")) { if(!v.endsWith("'")) throw new SyntaxError('unclosed YAML quote at line '+n); return v.slice(1,-1).replace(/''/g,"'"); }
  if (/^(?:null|~|true|false|[-+]?\d+(?:\.\d+)?)$/i.test(v) || /^[\[\]{}&*!|>@]/.test(v)) throw new SyntaxError('unsupported YAML scalar at line '+n);
  return v;
}
// Deliberately limited safe YAML subset: nested mappings and string scalars only.
function parseYamlRecord(text) {
  if(typeof text!=='string'||!text.trim()) throw new TypeError('YAML document must be non-empty');
  if(text.includes('\t')) throw new SyntaxError('tabs are forbidden in YAML indentation');
  const lines=text.split(/\r?\n/).map((raw,i)=>({indent:raw.match(/^ */)[0].length,text:raw.trim(),n:i+1})).filter(x=>x.text&&!x.text.startsWith('#'));
  if(!lines.length||lines[0].indent!==0) throw new SyntaxError('YAML root must be a mapping at indentation zero');
  let i=0;
  function mapping(indent) {
    const out={};
    while(i<lines.length) {
      const line=lines[i]; if(line.indent<indent) break;
      if(line.indent!==indent) throw new SyntaxError('invalid YAML indentation at line '+line.n);
      const m=/^([A-Za-z][A-Za-z0-9]*):(?:[ ]+(.*))?$/.exec(line.text);
      if(!m) throw new SyntaxError('only YAML key/value mappings are supported at line '+line.n);
      if(Object.hasOwn(out,m[1])) throw new SyntaxError('duplicate YAML key '+m[1]);
      i++;
      if(m[2]!==undefined) out[m[1]]=yamlScalar(m[2],line.n);
      else {
        if(i>=lines.length||lines[i].indent!==indent+2) throw new SyntaxError('expected nested mapping for '+m[1]);
        out[m[1]]=mapping(indent+2);
      }
    }
    return out;
  }
  const record=mapping(0);
  if(i!==lines.length) throw new SyntaxError('unexpected YAML trailing content');
  return record;
}
async function loadVettedKnowledge(options={}) {
  if(!plain(options)||Object.keys(options).some(k=>k!=='directory')) throw new TypeError('only directory option is allowed');
  const directory=options.directory??DEFAULT_DATA_DIRECTORY;
  if(typeof directory!=='string'||!directory.trim()) throw new TypeError('directory must be a local path');
  const entries=await fs.readdir(directory,{withFileTypes:true});
  const names=entries.filter(e=>e.isFile()&&/\.(?:json|ya?ml)$/i.test(e.name)).map(e=>e.name).sort();
  const records=[],ids=new Set();
  for(const name of names) {
    const body=await fs.readFile(path.join(directory,name),'utf8');
    if(Buffer.byteLength(body,'utf8')>1024*1024) throw new RangeError(name+' exceeds the file size limit');
    let parsed;
    try { parsed=path.extname(name).toLowerCase()==='.json'?JSON.parse(body):parseYamlRecord(body); }
    catch(error) { throw new Error(name+' parse error: '+error.message,{cause:error}); }
    const record=validateRecord(parsed,name);
    if(ids.has(record.id)) throw new Error(name+' duplicate record id: '+record.id);
    ids.add(record.id); records.push(record);
  }
  return Object.freeze(records);
}
module.exports={DEFAULT_DATA_DIRECTORY,loadVettedKnowledge,parseYamlRecord,validateRecord,isPlaceholderRecord};
