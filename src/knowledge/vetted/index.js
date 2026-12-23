'use strict';
const loader=require('./loader');
const retrieveVettedKnowledge=require('./retrieval');
module.exports=Object.freeze({
  DEFAULT_DATA_DIRECTORY:loader.DEFAULT_DATA_DIRECTORY,
  loadVettedKnowledge:loader.loadVettedKnowledge,
  retrieveVettedKnowledge,
  validateRecord:loader.validateRecord,
  isPlaceholderRecord:loader.isPlaceholderRecord
});
