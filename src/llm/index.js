'use strict';

const LLMProviderRegistry = require('./provider-registry');
const { LLMClient } = require('./llm-client');
const MockLLMProvider = require('./providers/mock-provider');
const OllamaProvider = require('./providers/ollama-provider');
const OpenAICompatibleProvider = require('./providers/openai-compatible-provider');
const LLMToolProposalValidator = require('./tool-proposal-validator');
const LLMToolApprovalGate = require('./tool-approval-gate');
const { LLMConversationSession, DEFAULT_SYSTEM_PROMPT } = require('./conversation-session');
const { LLMProviderError, PROVIDER_ERROR_CODES } = require('./provider-error');

module.exports = {
    LLMProviderRegistry,
    LLMClient,
    MockLLMProvider,
    OllamaProvider,
    OpenAICompatibleProvider,
    LLMToolProposalValidator,
    LLMToolApprovalGate,
    LLMConversationSession,
    DEFAULT_SYSTEM_PROMPT,
    LLMProviderError,
    PROVIDER_ERROR_CODES
};
