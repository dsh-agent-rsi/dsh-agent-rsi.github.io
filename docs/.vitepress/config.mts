import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'DSH Agent RSI',
  description: 'AI-first, agent-native experimental infrastructure for recursive self-improvement: Replay, Eval, Reader, and Orchestrator.',
  base: '/',
  cleanUrls: false,
  lastUpdated: true,
  ignoreDeadLinks: false,

  head: [
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: '32x32' }],
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
    ['meta', { name: 'theme-color', content: '#4D6BFE' }]
  ],

  themeConfig: {
    logo: '/favicon.svg',
    siteTitle: 'DSH Agent RSI',
    search: {
      provider: 'local',
      options: {
        locales: {
          'zh-CN': {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                noResultsText: '未找到相关结果',
                resetButtonTitle: '清除查询条件',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
              }
            }
          }
        }
      }
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/dsh-agent-rsi' }
    ],
    editLink: {
      pattern: 'https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io/edit/main/docs/:path',
      text: 'Edit this page on GitHub'
    }
  },

  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
      themeConfig: {
        nav: [
          { text: 'Philosophy', link: '/introduction/design-philosophy' },
          { text: 'Guide', link: '/getting-started/first-rsi-experiment' },
          { text: 'Concepts', link: '/concepts/core-concepts' },
          { text: 'Components', link: '/components/replay' },
          { text: 'For Agents', link: '/agent-integration/overview' },
          { text: 'Reference', link: '/reference/cli-and-protocol' }
        ],
        sidebar: [
          {
            text: 'Introduction',
            items: [
              { text: 'What is DSH Agent RSI?', link: '/introduction/what-is-dsh-agent-rsi' },
              { text: 'Design Philosophy', link: '/introduction/design-philosophy' },
              { text: 'Architecture & Operating Modes', link: '/introduction/architecture' }
            ]
          },
          {
            text: 'Getting Started',
            items: [
              { text: 'Installation', link: '/getting-started/installation' },
              { text: 'Quick Start', link: '/getting-started/quick-start' },
              { text: 'Your First RSI Experiment', link: '/getting-started/first-rsi-experiment' }
            ]
          },
          {
            text: 'Core Concepts',
            items: [
              { text: 'Core Concepts', link: '/concepts/core-concepts' }
            ]
          },
          {
            text: 'Components',
            items: [
              { text: 'Replay', link: '/components/replay' },
              { text: 'Eval', link: '/components/eval' },
              { text: 'Reader', link: '/components/reader' },
              { text: 'Orchestrator', link: '/components/orchestrator' }
            ]
          },
          {
            text: 'Agent Integration',
            items: [
              { text: 'Agent Integration Overview', link: '/agent-integration/overview' },
              { text: 'Autonomous Researcher Guide', link: '/agent-integration/autonomous-researcher-guide' }
            ]
          },
          {
            text: 'Research & Reference',
            items: [
              { text: 'Validity, Limitations & Roadmap', link: '/research/validity-and-limitations' },
              { text: 'Orthogonal Research Directions', link: '/research/orthogonal-research-directions' },
              { text: 'CLI & Protocol Reference', link: '/reference/cli-and-protocol' },
              { text: 'Upstream Releases & Sync', link: '/reference/releases' }
            ]
          }
        ]
      }
    },

    'zh-CN': {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'DSH Agent RSI',
      description: 'AI-first、Agent-native 的递归自我改进实验基础设施：Replay、Eval、Reader 与 Orchestrator。',
      themeConfig: {
        nav: [
          { text: '设计理念', link: '/zh-CN/introduction/design-philosophy' },
          { text: '快速实验', link: '/zh-CN/getting-started/first-rsi-experiment' },
          { text: '核心概念', link: '/zh-CN/concepts/core-concepts' },
          { text: '组件说明', link: '/zh-CN/components/replay' },
          { text: 'Agent 集成', link: '/zh-CN/agent-integration/overview' },
          { text: '参考手册', link: '/zh-CN/reference/cli-and-protocol' }
        ],
        sidebar: [
          {
            text: '简介',
            items: [
              { text: '什么是 DSH Agent RSI？', link: '/zh-CN/introduction/what-is-dsh-agent-rsi' },
              { text: '设计理念', link: '/zh-CN/introduction/design-philosophy' },
              { text: '架构与操作模式', link: '/zh-CN/introduction/architecture' }
            ]
          },
          {
            text: '快速上手',
            items: [
              { text: '安装指南', link: '/zh-CN/getting-started/installation' },
              { text: '快速开始', link: '/zh-CN/getting-started/quick-start' },
              { text: '第一次 RSI 实验教程', link: '/zh-CN/getting-started/first-rsi-experiment' }
            ]
          },
          {
            text: '核心概念',
            items: [
              { text: '核心概念', link: '/zh-CN/concepts/core-concepts' }
            ]
          },
          {
            text: '组件说明',
            items: [
              { text: 'Replay', link: '/zh-CN/components/replay' },
              { text: 'Eval', link: '/zh-CN/components/eval' },
              { text: 'Reader', link: '/zh-CN/components/reader' },
              { text: 'Orchestrator', link: '/zh-CN/components/orchestrator' }
            ]
          },
          {
            text: 'Agent 集成',
            items: [
              { text: 'Agent 集成总览', link: '/zh-CN/agent-integration/overview' },
              { text: '自主研究智能体指南', link: '/zh-CN/agent-integration/autonomous-researcher-guide' }
            ]
          },
          {
            text: '研究与参考',
            items: [
              { text: '可信度、已知限制与路线图', link: '/zh-CN/research/validity-and-limitations' },
              { text: '正交研究方向与可选模式', link: '/zh-CN/research/orthogonal-research-directions' },
              { text: 'CLI 与协议参考', link: '/zh-CN/reference/cli-and-protocol' },
              { text: '版本动态与自动同步', link: '/zh-CN/reference/releases' }
            ]
          }
        ],
        editLink: {
          pattern: 'https://github.com/dsh-agent-rsi/dsh-agent-rsi.github.io/edit/main/docs/:path',
          text: '在 GitHub 上编辑此页'
        },
        outline: { label: '本页目录' },
        docFooter: { prev: '上一页', next: '下一页' },
        lastUpdated: { text: '最后更新' },
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '外观'
      }
    }
  }
})
