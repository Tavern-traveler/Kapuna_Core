# Accessibility and Assistive Use

## 2026-12-25 — voice and tactile confirmation clarification

The heading and references to voice/tactile confirmation below describe possible future directions only, not v1 features or implementation authorization. Under the [Client Surface Interaction Contract](../Technical/Architecture/En_CLIENT_SURFACE_INTERACTION_CONTRACT.md), Voice and tactile surfaces are outside v1; a spoken phrase does not approve a consequential action. Voice input and TTS may be considered later only as optional input/output capabilities after Stage 10 and a separate review. Any future voice/tactile approval mechanism requires a separate ADR and security, privacy, and accessibility review.


See [Assistant Behaviour Guidelines](../Policies/En_ASSISTANT_BEHAVIOUR_GUIDELINES.md) for the intended interaction style.

### Vision, not a current feature claim

Kapuna_Core aims to become a friendly, adaptable assistant that can support different ages, abilities, and levels of technical experience. The following are design goals for future stages; they are not claims that the current experimental core already provides these capabilities.

### Voice and tactile confirmation — future directions

Voice and tactile confirmation are future surfaces only; neither is implemented. The approval gate requires explicit confirmation, but does not specifically require a CLI ID: other surfaces may present the exact proposal and obtain a separate explicit decision through the same approval path. Android is the first planned mobile surface; iOS is currently out of scope. Cross-platform mobile support is not promised. No child-facing mode is claimed to be safe for unsupervised use without a dedicated safety, privacy, and age-appropriateness review.

### Learning support

A future learning mode should:
- explain concepts step by step and adapt explanations to the learner's age and level;
- guide a student through reasoning instead of automatically completing every assignment;
- distinguish verified facts, uncertainty, and model-generated suggestions;
- encourage source checking and independent thinking;
- avoid collecting unnecessary information about a child;
- provide a guardian/teacher-supervised configuration for younger users.

The assistant must not impersonate a teacher, guarantee grades, or present uncertain answers as authoritative.

### Older adults and veterans

A future accessible mode should consider older adults, including veterans and people with limited experience using computers. Potential design features include:
- clear language, adjustable text size, high contrast, and simple navigation;
- optional speech input and output with visible controls;
- slower interaction and repeatable instructions;
- user-controlled reminders and practical everyday explanations;
- respectful tone without infantilizing the user;
- a clear way to ask a trusted person for help.

The assistant must not pretend to be a person, a veteran, a relative, or a government representative. It must not fabricate historical facts or personal memories. For medical, legal, financial, benefits, or emergency questions, it should explain uncertainty and direct the user to authoritative human services rather than acting as the sole authority.

### Media creation

Text, poetry, stories, images, audio, and video generation may be explored as separate optional modules. Each module must identify the model used, its licence, local hardware requirements, external data transfers, content restrictions, and resource consumption. Users should be able to disable each module independently.

### Child safety and privacy

No future child-facing mode should be described as suitable for unsupervised use until it has undergone a dedicated safety, privacy, and age-appropriateness review. Minimize data collection, avoid targeted advertising, do not profile children for monetization, and provide adult-supervised controls for external services and consequential actions.

### Evaluation before release

Before describing any accessibility or learning feature as ready, test it with representative users and review:
- usability and accessibility;
- age-appropriate language and content;
- privacy and data retention;
- hallucination and uncertainty handling;
- harmful or manipulative output;
- escalation to a trusted human;
- performance on modest hardware and assistive devices.
