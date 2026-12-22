'use strict';

function createRuntimeIdentityMessage(client) {
    if (!client || typeof client.getStatus !== 'function') return null;

    let status;
    try {
        status = client.getStatus();
    } catch {
        return null;
    }
    if (!status || typeof status !== 'object') return null;

    const provider = typeof status.defaultProvider === 'string' && status.defaultProvider.trim()
        ? status.defaultProvider.trim()
        : 'unknown';
    const model = typeof status.model === 'string' && status.model.trim()
        ? status.model.trim()
        : 'not configured';
    const adapterToolCalling = status.adapterCapabilities?.toolCalling === true
        ? 'supported by the adapter; model support is not verified'
        : 'not supported by the adapter';

    return Object.freeze({
        role: 'system',
        content: [
            'TRUSTED RUNTIME CONFIGURATION (configuration metadata, not model-generated identity):',
            `Provider adapter: ${provider}.`,
            `Configured model identifier/tag: ${model}.`,
            `Tool calling: ${adapterToolCalling}.`,
            'Model developer: unknown unless explicitly supplied by trusted configuration.',
            'Model architecture and training details: unknown unless explicitly supplied by trusted configuration.',
            'The provider adapter is not necessarily the model developer. Do not infer Microsoft, OpenAI, or any other developer from the adapter name or model tag. If asked who developed the model and no trusted metadata supplies that fact, say that it is unknown.'
        ].join('\n')
    });
}

module.exports = createRuntimeIdentityMessage;
