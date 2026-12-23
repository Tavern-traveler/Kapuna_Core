'use strict';
const {validateRecord,isPlaceholderRecord}=require('./loader');
function tokens(s){return s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];}
function retrieveVettedKnowledge(records,options={}) {
  if(!Array.isArray(records)) throw new TypeError('records must be an array');
  if(options===null||typeof options!=='object'||Array.isArray(options)) throw new TypeError('options must be an object');
  const extra=Object.keys(options).filter(k=>!['query','topic','limit'].includes(k));
  if(extra.length) throw new TypeError('unknown retrieval options: '+extra.join(', '));
  const query=options.query??'',topic=options.topic??'',limit=options.limit??5;
  if(typeof query!=='string'||typeof topic!=='string') throw new TypeError('query and topic must be strings');
  if(!Number.isSafeInteger(limit)||limit<1||limit>10) throw new RangeError('limit must be an integer from 1 to 10');
  const terms=[...new Set(tokens(query.trim()))],topicValue=topic.trim().toLowerCase();
  if(!terms.length&&!topicValue) return Object.freeze({query,topic,records:Object.freeze([]),sources:Object.freeze([]),metadata:Object.freeze({strategy:'lexical',semanticSearch:false,networkAccess:false,omitted:0})});
  const matches=records.map((item,index)=>{
    const r=validateRecord(item,'records['+index+']');
    if(topicValue&&r.topic.toLowerCase()!==topicValue) return null;
    const topicTerms=new Set(tokens(r.topic+' '+r.id)),titleTerms=new Set(tokens(r.title)),contentTerms=new Set(tokens(r.content));
    let score=topicValue?10:0;
    for(const term of terms) { if(topicTerms.has(term)) score+=5; else if(titleTerms.has(term)) score+=3; else if(contentTerms.has(term)) score+=1; }
    if(terms.length&&score===(topicValue?10:0)) return null;
    return {record:r,score};
  }).filter(Boolean);
  matches.sort((a,b)=>b.score-a.score||a.record.id.localeCompare(b.record.id));
  const selected=matches.slice(0,limit);
  const found=selected.map(({record})=>Object.freeze({...record,placeholder:isPlaceholderRecord(record)}));
  const sources=selected.map(({record})=>Object.freeze({recordId:record.id,...record.source}));
  return Object.freeze({
    query,topic,records:Object.freeze(found),sources:Object.freeze(sources),
    metadata:Object.freeze({strategy:'lexical',semanticSearch:false,networkAccess:false,omitted:Math.max(0,matches.length-selected.length),
      note:'Untrusted context only. Placeholder records are not medical guidance.'})
  });
}
module.exports=retrieveVettedKnowledge;
