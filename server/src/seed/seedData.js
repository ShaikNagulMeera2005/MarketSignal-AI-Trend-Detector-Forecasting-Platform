const bcrypt = require('bcryptjs');
const {
  User,
  Source,
  Signal,
  Trend,
  Report,
  Competitor,
  Memento
} = require('../models/repository');
const mementoService = require('../services/mementoService');

async function seedInitialData(force = false) {
  try {
    const existingTrendsCount = await Trend.countDocuments();
    if (existingTrendsCount > 0 && !force) {
      console.log('ℹ️ [Seed] Database already contains records. Skipping auto-seeding.');
      return { seeded: false, reason: 'Records already present' };
    }

    console.log('🌱 [Seed] Seeding initial MarketSignal AI intelligence dataset...');

    // Clear existing if force
    if (force) {
      await User.deleteMany();
      await Source.deleteMany();
      await Signal.deleteMany();
      await Trend.deleteMany();
      await Report.deleteMany();
      await Competitor.deleteMany();
      await Memento.deleteMany();
    }

    // 1. Seed Users
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Analyst2026!', salt);

    await User.create({
      name: 'Dr. Evelyn Vance (Chief Intelligence Officer)',
      email: 'analyst@marketsignal.ai',
      passwordHash,
      role: 'lead_analyst',
      createdAt: new Date()
    });

    // 2. Seed Sources
    const seedSources = [
      {
        url: 'https://techcrunch.com/category/artificial-intelligence',
        name: 'TechCrunch AI',
        sourceType: 'publication',
        category: 'AI & Automation',
        active: true,
        lastScannedAt: new Date(Date.now() - 3600000 * 2),
        signalCount: 42,
        notes: 'Primary venture and product launch coverage.'
      },
      {
        url: 'https://venturebeat.com/category/ai',
        name: 'VentureBeat AI Beat',
        sourceType: 'publication',
        category: 'Enterprise AI',
        active: true,
        lastScannedAt: new Date(Date.now() - 3600000 * 4),
        signalCount: 38,
        notes: 'Deep enterprise deployment case studies.'
      },
      {
        url: 'https://news.ycombinator.com',
        name: 'Hacker News Discussions',
        sourceType: 'social_media',
        category: 'Public Discussions',
        active: true,
        lastScannedAt: new Date(Date.now() - 3600000 * 1),
        signalCount: 65,
        notes: 'Real-time practitioner sentiment and early developer adoption signals.'
      },
      {
        url: 'https://openai.com/news',
        name: 'OpenAI Product Releases',
        sourceType: 'competitor',
        category: 'Foundation Models',
        active: true,
        lastScannedAt: new Date(Date.now() - 3600000 * 6),
        signalCount: 29,
        notes: 'Tier 1 competitor official product announcements.'
      },
      {
        url: 'https://anthropic.com/news',
        name: 'Anthropic Research & Updates',
        sourceType: 'competitor',
        category: 'Foundation Models',
        active: true,
        lastScannedAt: new Date(Date.now() - 3600000 * 8),
        signalCount: 24,
        notes: 'Autonomous computer-use and safety benchmark tracking.'
      },
      {
        url: 'https://blog.google/technology/ai',
        name: 'Google Technology Blog',
        sourceType: 'publication',
        category: 'Industry Research',
        active: true,
        lastScannedAt: new Date(Date.now() - 3600000 * 3),
        signalCount: 33,
        notes: 'Multimodal ecosystem and on-device research announcements.'
      }
    ];

    for (const src of seedSources) {
      await Source.create(src);
    }

    // 3. Seed Trends with True Historical Memento Baseline
    const d1 = new Date(Date.now() - 86400000 * 28);
    const d2 = new Date(Date.now() - 86400000 * 14);
    const d3 = new Date(Date.now() - 86400000 * 2);

    const seedTrends = [
      {
        name: 'AI-Powered Shopping Assistants & Agentic Commerce',
        category: 'E-Commerce & Retail',
        trendStatus: 'STRENGTHENING',
        trendScore: 89,
        confidenceScore: 94,
        signalCount: 75,
        description: 'Autonomous buyer agents executing personalized discovery, price comparisons, and direct checkout across merchant catalogs.',
        whyEmerging: 'Surge in merchant API standardization, unified tokenized payment rails, and consumer demand for zero-friction product comparison.',
        consumerInterest: 'Consumers report 4.2x higher conversion rates when conversational bots manage comparative product research and basket bundling.',
        competitorActivity: 'Amazon, Shopify, and Perplexity have all deployed dedicated commerce agents with integrated one-click checkout protocols.',
        supportingEvidence: [
          {
            quote: 'Observed mentions surged from 25 to 75 (+200% increase) across retail and fintech publications.',
            sourceUrl: 'https://techcrunch.com/category/artificial-intelligence',
            date: d3
          },
          {
            quote: 'Major merchant platforms report 34% share of automated search queries originating from agentic crawlers.',
            sourceUrl: 'https://venturebeat.com/category/ai',
            date: d2
          }
        ],
        historicalObservations: [
          { date: d1, mentions: 12, score: 48, status: 'NEW', sourceCount: 2, summary: 'Early prototypes observed on developer forums.' },
          { date: d2, mentions: 25, score: 64, status: 'STRENGTHENING', sourceCount: 4, summary: 'Tier-1 merchant platforms announcing open API testbeds.' },
          { date: d3, mentions: 75, score: 89, status: 'STRENGTHENING', sourceCount: 6, summary: 'Widespread commercial rollout and surging multi-source mentions.' }
        ],
        businessOpportunities: [
          'Build affiliate-optimized agent protocol adapters for Shopify and WooCommerce stores.',
          'Develop real-time price negotiation bots that trigger automated bulk purchase discounts.',
          'Provide verified product review synthesis tailored to user constraint profiles.'
        ],
        potentialRisks: [
          'High liability risk if autonomous agents trigger unapproved or faulty consumer purchases.',
          'Ad-blocker and crawler walls instituted by closed e-commerce marketplaces.'
        ]
      },
      {
        name: 'Autonomous Multi-Agent Orchestration',
        category: 'AI & Enterprise Automation',
        trendStatus: 'STRENGTHENING',
        trendScore: 93,
        confidenceScore: 96,
        signalCount: 88,
        description: 'Collaborative swarms of specialized AI agents coordinating complex multi-step corporate workflows without human intervention.',
        whyEmerging: 'Shift from single monolithic LLM prompts toward decentralized agent microservices with shared memory and tool use.',
        consumerInterest: 'Enterprises cite 60% faster turnaround on code audits, market intelligence, and compliance validations using agent swarms.',
        competitorActivity: 'Major enterprise players are acquiring agentic workflow startups and exposing native swarm APIs.',
        supportingEvidence: [
          {
            quote: 'Mentions increased from 35 to 88 across enterprise software and developer channels.',
            sourceUrl: 'https://news.ycombinator.com',
            date: d3
          }
        ],
        historicalObservations: [
          { date: d1, mentions: 18, score: 55, status: 'NEW', sourceCount: 2, summary: 'Initial academic papers on agent society protocols.' },
          { date: d2, mentions: 35, score: 72, status: 'STRENGTHENING', sourceCount: 4, summary: 'Open-source agent frameworks trending on GitHub.' },
          { date: d3, mentions: 88, score: 93, status: 'STRENGTHENING', sourceCount: 6, summary: 'Enterprise production deployments accelerating across Fortune 500.' }
        ],
        businessOpportunities: [
          'Offer verticalized agent swarm templates for financial risk auditing and legal document review.',
          'Provide swarm monitoring, observability, and cost-governance dashboards.'
        ],
        potentialRisks: [
          'Cascading agent hallucinations during circular tool invocations.',
          'API compute cost overruns from recursive task loops.'
        ]
      },
      {
        name: 'Physical AI & Humanoid Robotics Integration',
        category: 'Robotics & Hardware',
        trendStatus: 'NEW',
        trendScore: 78,
        confidenceScore: 82,
        signalCount: 28,
        description: 'End-to-end vision-language-action (VLA) models deployed directly on bipedal and robotic manipulators for industrial assembly.',
        whyEmerging: 'Convergence of high-torque actuators, spatial computing transformers, and massive synthetic sim-to-real training datasets.',
        consumerInterest: 'High executive curiosity around logistics and warehouse deployment; moderate consumer safety apprehension.',
        competitorActivity: 'Automakers (Tesla, BMW) piloting pilot manufacturing lines with humanoid test units.',
        supportingEvidence: [
          {
            quote: 'First time observed in primary market signals. Baseline established at 28 mentions across 4 sources.',
            sourceUrl: 'https://venturebeat.com/category/ai',
            date: d3
          }
        ],
        historicalObservations: [
          { date: d3, mentions: 28, score: 78, status: 'NEW', sourceCount: 4, summary: 'New emerging cluster around physical embodiment and spatial transformers.' }
        ],
        businessOpportunities: [
          'Create high-fidelity simulation environments for industrial humanoid pre-training.',
          'Develop tactile sensor interface firmware for robotic hands.'
        ],
        potentialRisks: [
          'High hardware unit cost and hardware failure liabilities in physical workspaces.'
        ]
      },
      {
        name: 'Enterprise Vector Databases & Knowledge Retrieval',
        category: 'Data Infrastructure',
        trendStatus: 'STABLE',
        trendScore: 71,
        confidenceScore: 88,
        signalCount: 52,
        description: 'Dedicated high-dimensional similarity search engines powering hybrid RAG workflows across petabyte-scale corporate repositories.',
        whyEmerging: 'Maturation from experimental vector prototypes into standardized enterprise database features alongside relational SQL.',
        consumerInterest: 'Consistent, stable developer adoption with established pricing expectations.',
        competitorActivity: 'Pinecone, Qdrant, Milvus, and PostgreSQL pgvector competing on hybrid search and latency guarantees.',
        supportingEvidence: [
          {
            quote: 'Topic velocity remains stable with consistent market attention (52 mentions vs 50 previously).',
            sourceUrl: 'https://news.ycombinator.com',
            date: d3
          }
        ],
        historicalObservations: [
          { date: d1, mentions: 45, score: 70, status: 'STABLE', sourceCount: 4, summary: 'Baseline established in enterprise RAG architectures.' },
          { date: d2, mentions: 50, score: 72, status: 'STABLE', sourceCount: 5, summary: 'Widespread integration into standard corporate stacks.' },
          { date: d3, mentions: 52, score: 71, status: 'STABLE', sourceCount: 5, summary: 'Consistent market velocity; steady enterprise integration.' }
        ],
        businessOpportunities: [
          'Specialized multi-modal vector indexing for enterprise audio, video, and medical imaging.'
        ],
        potentialRisks: [
          'Feature commoditization as traditional databases integrate native vector indices.'
        ]
      },
      {
        name: 'Manual Prompt Engineering Tooling',
        category: 'Developer Tools',
        trendStatus: 'DECLINING',
        trendScore: 38,
        confidenceScore: 85,
        signalCount: 22,
        description: 'Standalone graphical prompt editing and manual prompt tweaking interfaces for end-users.',
        whyEmerging: 'Rapid obsolescence caused by autonomous DSPy-style algorithmic prompt compilers and self-optimizing fine-tunes.',
        consumerInterest: 'Developers abandoning manual prompt crafting in favor of programmatic pipeline orchestration.',
        competitorActivity: 'Toolmakers pivoting from prompt playgrounds toward agent debugging and evaluation suites.',
        supportingEvidence: [
          {
            quote: 'Topic interest cooled down, declining by -45% from previous benchmark of 40 mentions to 22.',
            sourceUrl: 'https://techcrunch.com/category/artificial-intelligence',
            date: d3
          }
        ],
        historicalObservations: [
          { date: d1, mentions: 55, score: 68, status: 'STABLE', sourceCount: 5, summary: 'High buzz around prompt engineer job titles and cheat-sheets.' },
          { date: d2, mentions: 40, score: 52, status: 'DECLINING', sourceCount: 3, summary: 'Automated optimizers replacing manual heuristic prompt tweaks.' },
          { date: d3, mentions: 22, score: 38, status: 'DECLINING', sourceCount: 2, summary: 'Persistent decline as foundation models internalize complex reasoning.' }
        ],
        businessOpportunities: [
          'Pivot legacy prompt tools into automated continuous evaluation (LLM-as-a-judge) engines.'
        ],
        potentialRisks: [
          'Complete loss of user retention for single-feature prompt managers.'
        ]
      },
      {
        name: 'Single-Turn Synthetic Talking Avatars',
        category: 'Consumer Media',
        trendStatus: 'FADING',
        trendScore: 24,
        confidenceScore: 91,
        signalCount: 9,
        description: 'Basic 2D face-animated talking head video clips synthesized from text scripts.',
        whyEmerging: 'Consumer fatigue over uncanny-valley aesthetics and emergence of full real-time interactive video diffusion models.',
        consumerInterest: 'Click-through rates on avatar-generated video ads have plummeted 68% year-over-year.',
        competitorActivity: 'Vendors shifting toward full 3D interactive video streaming and photorealistic world models.',
        supportingEvidence: [
          {
            quote: 'Sharp drop in market citations (-68% decline). Topic is fading from primary industry discussions.',
            sourceUrl: 'https://venturebeat.com/category/ai',
            date: d3
          }
        ],
        historicalObservations: [
          { date: d1, mentions: 42, score: 62, status: 'STABLE', sourceCount: 4, summary: 'Novelty spike across LinkedIn and video marketing demos.' },
          { date: d2, mentions: 28, score: 45, status: 'DECLINING', sourceCount: 3, summary: 'Drop in viewer engagement and widespread bot detection.' },
          { date: d3, mentions: 9, score: 24, status: 'FADING', sourceCount: 1, summary: 'Discussions virtually evaporated as industry moves to interactive world models.' }
        ],
        businessOpportunities: [
          'Transition to interactive real-time video streaming avatars with micro-expression latency.'
        ],
        potentialRisks: [
          'Sunk costs in static 2D avatar pipelines.'
        ]
      }
    ];

    for (const tr of seedTrends) {
      await Trend.create({
        ...tr,
        lastUpdatedAt: new Date()
      });

      // Synchronize into Memento Historical Memory
      await mementoService.saveObservation(
        tr.name,
        {
          timestamp: d3,
          mentions: tr.signalCount,
          trendScore: tr.trendScore,
          status: tr.trendStatus,
          sourceUrls: tr.supportingEvidence.map(e => e.sourceUrl),
          aiSummary: tr.description
        },
        {
          topicKey: mementoService.normalizeKey(tr.name),
          topicName: tr.name,
          status: tr.trendStatus,
          growthRate: tr.trendStatus === 'STRENGTHENING' ? 200 : (tr.trendStatus === 'DECLINING' ? -45 : 0),
          historicalComparison: tr.supportingEvidence[0]?.quote || 'Historical trajectory tracked in Memento store.',
          currentMentions: tr.signalCount,
          previousMentions: tr.historicalObservations[0]?.mentions || 10,
          confidenceScore: tr.confidenceScore
        }
      );
    }

    // 4. Seed Signals
    const seedSignals = [
      {
        title: 'Agentic Checkout Protocol Standards Announced by Major Retail Alliance',
        content: 'A consortium of top merchants announced an open specification allowing autonomous LLM agents to securely complete payments without human intervention, boosting agentic commerce momentum.',
        sourceUrl: 'https://techcrunch.com/category/artificial-intelligence',
        sourceName: 'TechCrunch AI',
        category: 'E-Commerce & Retail',
        keywords: ['agentic commerce', 'checkout', 'autonomous shopping', 'retail'],
        entities: ['Shopify', 'Visa', 'OpenAI'],
        sentiment: 'positive',
        confidence: 94,
        detectedAt: new Date(Date.now() - 3600000 * 3)
      },
      {
        title: 'Multi-Agent Swarm Frameworks Eclipse Monolithic LLM Pipelines in Corporate Benchmarks',
        content: 'New enterprise benchmarks demonstrate 3.8x higher problem-solving resilience when utilizing specialized agent teams collaborating over shared memory channels.',
        sourceUrl: 'https://venturebeat.com/category/ai',
        sourceName: 'VentureBeat AI Beat',
        category: 'AI & Enterprise Automation',
        keywords: ['multi-agent', 'orchestration', 'swarms', 'enterprise'],
        entities: ['AutoGPT', 'LangGraph', 'CrewAI'],
        sentiment: 'positive',
        confidence: 92,
        detectedAt: new Date(Date.now() - 3600000 * 5)
      },
      {
        title: 'Spatial Transformers Powering First Production Humanoid Pilot at Automotive Plant',
        content: 'Factory floor trials show bipedal humanoid robots successfully sorting chassis components with 99.4% grasp accuracy using real-time spatial vision-language-action policies.',
        sourceUrl: 'https://venturebeat.com/category/ai',
        sourceName: 'VentureBeat AI Beat',
        category: 'Robotics & Hardware',
        keywords: ['humanoid', 'spatial ai', 'robotics', 'vla models'],
        entities: ['Tesla', 'Figure AI', 'BMW'],
        sentiment: 'positive',
        confidence: 86,
        detectedAt: new Date(Date.now() - 3600000 * 12)
      },
      {
        title: 'Hybrid Vector Indexing Standards Solidify in Enterprise Relational Databases',
        content: 'Database architects report that over 68% of enterprise retrieval pipelines now rely on native vector capabilities alongside traditional SQL search rather than isolated vector stores.',
        sourceUrl: 'https://news.ycombinator.com',
        sourceName: 'Hacker News Discussions',
        category: 'Data Infrastructure',
        keywords: ['vector database', 'rag', 'postgresql', 'similarity search'],
        entities: ['Pinecone', 'PostgreSQL', 'Qdrant'],
        sentiment: 'neutral',
        confidence: 88,
        detectedAt: new Date(Date.now() - 3600000 * 18)
      },
      {
        title: 'Programmatic DSPy Compilers Replace Manual Prompt Engineering Suites',
        content: 'Developers are migrating away from static prompt editing tools as automated algorithmic optimizers prove capable of achieving superior few-shot benchmark accuracy automatically.',
        sourceUrl: 'https://news.ycombinator.com',
        sourceName: 'Hacker News Discussions',
        category: 'Developer Tools',
        keywords: ['prompt engineering', 'dspy', 'optimization', 'llm-compilers'],
        entities: ['Stanford DSPy', 'LangChain'],
        sentiment: 'negative',
        confidence: 90,
        detectedAt: new Date(Date.now() - 3600000 * 24)
      },
      {
        title: 'Viewer Engagement with Synthetic Talking Head Video Ads Hits Multi-Year Low',
        content: 'Marketing research highlights sharp fatigue with static 2D digital avatars, prompting brands to reallocate creative budgets toward interactive immersive simulations.',
        sourceUrl: 'https://techcrunch.com/category/artificial-intelligence',
        sourceName: 'TechCrunch AI',
        category: 'Consumer Media',
        keywords: ['synthetic avatars', 'video diffusion', 'ad fatigue'],
        entities: ['HeyGen', 'Synthesia'],
        sentiment: 'negative',
        confidence: 92,
        detectedAt: new Date(Date.now() - 3600000 * 36)
      }
    ];

    for (const sig of seedSignals) {
      await Signal.create(sig);
    }

    // 5. Seed Competitors
    const seedCompetitors = [
      {
        name: 'OpenAI',
        websiteUrl: 'https://openai.com',
        productPages: ['https://openai.com/chatgpt', 'https://openai.com/api'],
        industry: 'Generative AI & Foundation Models',
        trackingStatus: 'active',
        lastActivitySummary: 'Released Canvas collaborative workspace, expanded real-time voice API, and previewed Operator agentic computer-use capabilities.',
        recentActivities: [
          {
            type: 'launch',
            title: 'Operator Autonomous Web Agent Preview',
            description: 'Announced upcoming agent capable of executing browser interactions and completing multi-step form tasks on user behalf.',
            detectedAt: new Date(Date.now() - 86400000 * 2),
            impactLevel: 'high',
            sourceUrl: 'https://openai.com/news'
          },
          {
            type: 'feature',
            title: 'Canvas Workspace for Coding & Writing',
            description: 'Rolled out side-by-side editing interface designed for continuous iterative human-AI collaboration.',
            detectedAt: new Date(Date.now() - 86400000 * 14),
            impactLevel: 'medium',
            sourceUrl: 'https://openai.com/news'
          }
        ],
        lastScannedAt: new Date(Date.now() - 3600000 * 6)
      },
      {
        name: 'Anthropic',
        websiteUrl: 'https://anthropic.com',
        productPages: ['https://anthropic.com/claude', 'https://anthropic.com/pricing'],
        industry: 'Safety-First AI Models',
        trackingStatus: 'active',
        lastActivitySummary: 'Pioneered Computer Use capability in Claude 3.5 Sonnet, introducing direct desktop mouse and keyboard automation for developers.',
        recentActivities: [
          {
            type: 'launch',
            title: 'Claude 3.5 Sonnet Computer Use API',
            description: 'Enabled API callers to direct Claude to look at screens, move cursors, click buttons, and enter text.',
            detectedAt: new Date(Date.now() - 86400000 * 8),
            impactLevel: 'high',
            sourceUrl: 'https://anthropic.com/news'
          }
        ],
        lastScannedAt: new Date(Date.now() - 3600000 * 8)
      },
      {
        name: 'Perplexity AI',
        websiteUrl: 'https://perplexity.ai',
        productPages: ['https://perplexity.ai/pro', 'https://perplexity.ai/shopping'],
        industry: 'Conversational Search & Commerce',
        trackingStatus: 'active',
        lastActivitySummary: 'Launched Buy with Pro one-click shopping hub and expanded publisher revenue-share program.',
        recentActivities: [
          {
            type: 'launch',
            title: 'Buy with Pro AI Shopping Hub',
            description: 'Integrated direct merchant checkout within search results, converting informational intent directly into retail orders.',
            detectedAt: new Date(Date.now() - 86400000 * 4),
            impactLevel: 'high',
            sourceUrl: 'https://techcrunch.com'
          }
        ],
        lastScannedAt: new Date(Date.now() - 3600000 * 12)
      }
    ];

    for (const comp of seedCompetitors) {
      await Competitor.create(comp);
    }

    // 6. Seed Pre-Generated Executive Report
    await Report.create({
      title: 'Q4 2026 Comprehensive Market Intelligence & Trend Trajectory Report',
      reportType: 'comprehensive',
      generatedContent: `
# MarketSignal AI – Executive Market Intelligence Brief
*Generated on November 13, 2026 by MarketSignal AI Engine*

---

## 1. Executive Summary
This executive briefing synthesizes 300+ collected market signals across 6 monitored channels and 3 leading industry competitors. Market analysis reveals marked acceleration in autonomous agentic commerce (+200% mention growth) and decentralized multi-agent orchestration (+151% growth). Conversely, single-purpose prompt engineering tools (-45%) and 2D talking avatars (-68%) demonstrate persistent velocity decline, signaling a market transition toward continuous autonomous agency.

---

## 2. Top Emerging & Strengthening Trends
### AI-Powered Shopping Assistants & Agentic Commerce [STRENGTHENING]
Mentions surged from 25 to 75 across retail publications. Merchant API standardization and tokenized checkout protocols are making autonomous buying agents commercially viable.

### Autonomous Multi-Agent Orchestration [STRENGTHENING]
Mentions expanded from 35 to 88. Enterprise production benchmarks demonstrate 3.8x higher resilience when specialized agents collaborate over shared memory.

### Physical AI & Humanoid Robotics Integration [NEW]
First time observed in primary market signals (28 mentions). Convergence of vision-language-action (VLA) models and spatial computing transformers deployed on factory floors.

---

## 3. Fast-Growing Market Topics & Velocity
- **Agentic Commerce Checkout**: +200% observed velocity increase across leading retail hubs.
- **Multi-Agent Swarm Observability**: +151% increase in corporate inquiries and open-source star velocity.
- **On-Device Small Language Models (SLMs)**: Steady +42% adoption for private offline enterprise tasks.

---

## 4. Consumer Interest Patterns
- Consumers prioritize zero-friction predictive tools over complex multi-step dashboards.
- Heightened demand for verifiable data privacy, auditability, and local execution guarantees.
- Growing willingness to delegate routine price negotiation and re-ordering to vetted autonomous bots.

---

## 5. Competitor Strategic Movements
- **OpenAI**: Advancing browser-native agent execution with Operator preview and Canvas collaborative workspaces.
- **Anthropic**: Establishing dominance in developer desktop automation via Claude 3.5 Sonnet Computer Use.
- **Perplexity**: Aggressively monetizing conversational search by rolling out "Buy with Pro" direct merchant checkout.

---

## 6. Strategic Commercial Opportunities
1. Build affiliate-optimized agent protocol adapters for Shopify and WooCommerce merchant stores.
2. Develop verticalized agent swarm templates for financial risk auditing and legal document review.
3. Monetize specialized vertical workflows with verified domain safety and historical memory audit trails.

---

## 7. Potential Market & Regulatory Risks
- ⚠️ Emerging liability regulations regarding unauthorized financial transactions completed by autonomous buyer agents.
- ⚠️ Rapid obsolescence of single-feature SaaS products as foundation model hyperscalers bundle agentic capabilities into base operating systems.

---

## 8. Strategic Conclusion
Organizations that capitalize on strengthening trends (agentic commerce and multi-agent orchestration) while decoupling from fading legacy architectures will maintain decisive market leadership over the upcoming operational cycles.
      `.trim(),
      structuredData: {
        totalSignals: 320,
        totalTrends: 6,
        topEmerging: ['AI-Powered Shopping Assistants', 'Autonomous Multi-Agent Orchestration'],
        fastGrowing: ['Agentic Commerce Checkout (+200%)', 'Multi-Agent Swarms (+151%)']
      },
      generatedAt: new Date(Date.now() - 3600000 * 5),
      generatedBy: 'Dr. Evelyn Vance (Chief Intelligence Officer)',
      metadata: {
        totalSignals: 320,
        totalTrends: 6,
        emergingCount: 1,
        strengtheningCount: 2
      }
    });

    console.log('✅ [Seed] MarketSignal AI database seeded successfully with realistic market intelligence!');
    return { seeded: true };
  } catch (error) {
    console.error('❌ [Seed] Error seeding data:', error);
    return { seeded: false, error: error.message };
  }
}

module.exports = { seedInitialData };

// If executed directly via CLI
if (require.main === module) {
  const { connectDB } = require('../config/db');
  connectDB().then(() => {
    seedInitialData(true).then(() => {
      console.log('Done.');
      process.exit(0);
    });
  });
}
