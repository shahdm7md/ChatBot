window.LOCALES = window.LOCALES || {};
window.LOCALES.en = {
  appName: 'ShahdGPT',
  appTagline: 'Clean chat, image, vision, and speech in one shell.',
  nav: {
    chat: 'Chat',
    image: 'Image',
    vision: 'Vision',
    speech: 'Speech'
  },
  sidebar: {
    newChat: 'New Chat',
    recent: 'Recent chats',
    empty: 'No conversations yet.'
  },
  composer: {
    chat: 'Ask anything...',
    image: 'Describe the image...',
    vision: 'Ask about the attached image...',
    speech: 'Type text to speak...'
  },
  welcome: {
    heading: 'Chat with ShahdGPT',
    body: 'Pick a mode and send a message.'
  },
  emptyState: {
    title: 'Ready when you are',
    body: 'Pick a mode, type a message, and the assistant will answer immediately.'
  },
  models: {
    chat: 'gpt-4o-mini',
    image: 'gpt-image-1 → Pollinations AI',
    vision: 'gpt-4o-mini',
    speech: 'gpt-4o-mini-tts'
  },
  featureCards: {
    chat: {
      title: 'Chat',
      description: 'General conversation, brainstorming, and quick help.'
    },
    image: {
      title: 'Image',
      description: 'Generate a scene from plain language.'
    },
    vision: {
      title: 'Vision',
      description: 'Upload an image and ask anything about it.'
    },
    speech: {
      title: 'Speech',
      description: 'Convert text to audio from the composer.'
    }
  },
  status: {
    missingKey: 'Add your OpenAI key in config.js to send requests.',
    localImageDemo: 'Image mode tries OpenAI first, then falls back to Pollinations AI.',
    imageTooLarge: 'Image too large. Max size is 20MB.',
    imageInvalid: 'Please choose an image file.',
    attached: 'Image attached',
    remove: 'remove',
    hereYouGo: 'Here you go.',
    noResponse: 'No response',
    apiErrorPrefix: 'Error:',
    loading: 'Loading...'
  }
};
