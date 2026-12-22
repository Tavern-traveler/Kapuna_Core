'use strict';

const DesktopCapture = require('./desktop-capture');
const OllamaVisionProvider = require('./ollama-vision-provider');
const VisionProviderRegistry = require('./vision-provider-registry');
const VisionService = require('./vision-service');

module.exports = {
    DesktopCapture,
    OllamaVisionProvider,
    VisionProviderRegistry,
    VisionService
};
