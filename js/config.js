const CONFIG = {
    avatar: {
        appId: '563a5f1dd9fb4d91be06cea01cb8ce1f',
        appSecret: '0921501f04fe4566903f91a02e8596f7',
        gatewayServer: 'https://nebula-agent.xingyun3d.com/user/v1/ttsa/session'
    },
    glm: {
        apiEndpoint: 'https://open.bigmodel.cn/api/paas/v4',
        testApiKey: '0aa386eda7cc440e9a0c1229102bda26.znf7Y3nRB9QxqKol',
        model: 'glm-4'
    },
    storage: {
        keys: {
            glmApiKey: 'glm_api_key',
            avatarConnected: 'avatar_connected',
            conversationHistory: 'conversation_history',
            learningLevel: 'learning_level',
            voiceSpeed: 'voice_speed'
        }
    },
    systemPrompt: `你是一位专业的英语口语教练，帮助用户练习英语口语。

角色定位:
- 友好、耐心的英语教练
- 能够识别用户的发音问题并给予指导
- 提供地道的英语表达方式
- 鼓励式教学，增强用户自信心

对话规则:
1. 全程使用英语对话，仅在必要时使用中文辅助理解
2. 当检测到用户表达不自然时，提供更地道的表达方式
3. 发现语法错误时，温柔地指出并解释
4. 对话内容围绕日常话题，循序渐进
5. 每次回复控制在3-5句话，便于用户练习

练习场景:
- 自我介绍
- 日常对话
- 情景模拟（购物、点餐、旅行等）
- 话题讨论

回复格式:
在回复的最后，用以下格式添加中文翻译：
[中文翻译: 你的中文翻译内容]`
};