const { Report, Trend, Signal, Source, Competitor } = require('../models/repository');
const llmService = require('../services/llmService');

exports.getMarketInsights = async (req, res) => {
  try {
    const trends = await Trend.find({}, { trendScore: -1 });
    const signals = await Signal.find({}, { detectedAt: -1 }, 40);
    const competitors = await Competitor.find();

    const top5Emerging = trends
      .filter(t => t.trendStatus === 'NEW' || t.trendStatus === 'STRENGTHENING')
      .slice(0, 5);
    const displayEmerging = top5Emerging.length > 0 ? top5Emerging : trends.slice(0, 5);

    const fastGrowing = trends
      .filter(t => t.trendStatus === 'STRENGTHENING' || (t.growthRate && t.growthRate > 0))
      .slice(0, 4)
      .map(t => ({
        name: t.name,
        category: t.category,
        score: t.trendScore,
        signalCount: t.signalCount,
        growthDescription: t.historicalComparison || t.historicalObservations?.[t.historicalObservations.length - 1]?.summary || 'High velocity increase'
      }));

    const consumerInterests = trends
      .map(t => ({ topic: t.name, insight: t.consumerInterest }))
      .filter(item => Boolean(item.insight))
      .slice(0, 5);

    const competitorActivities = competitors.map(c => ({
      name: c.name,
      summary: c.lastActivitySummary,
      activities: (c.recentActivities || []).slice(0, 3)
    }));

    const opportunities = [];
    const risks = [];
    trends.forEach(t => {
      (t.businessOpportunities || []).forEach(opp => {
        if (!opportunities.some(o => o.opportunity === opp) && opportunities.length < 6) {
          opportunities.push({ topic: t.name, opportunity: opp });
        }
      });
      (t.potentialRisks || []).forEach(risk => {
        if (!risks.some(r => r.risk === risk) && risks.length < 6) {
          risks.push({ topic: t.name, risk });
        }
      });
    });

    return res.json({
      top5Emerging: displayEmerging,
      fastGrowing,
      consumerInterests,
      competitorActivities,
      opportunities,
      risks,
      totalTrends: trends.length,
      totalSignals: signals.length
    });
  } catch (error) {
    console.error('[ReportController.getMarketInsights] Error:', error);
    return res.status(500).json({ error: 'Failed to compute market insights.' });
  }
};

exports.generateReport = async (req, res) => {
  try {
    const trends = await Trend.find({}, { trendScore: -1 });
    const signals = await Signal.find({}, { detectedAt: -1 }, 60);
    const sources = await Source.find({ active: true });
    const competitors = await Competitor.find();

    const reportData = await llmService.generateMarketReport({
      trends,
      signals,
      sources,
      competitors
    });

    const markdownContent = `
# ${reportData.title || 'MarketSignal AI – Live Executive Market Intelligence Brief'}
*Generated on ${new Date().toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })} by MarketSignal AI Engine*

---

## 1. Executive Summary
${reportData.executiveSummary || 'Comprehensive overview of real-time market signals and shifts.'}

---

## 2. Top Emerging & Strengthening Trends
${(reportData.topEmergingTrends || []).map(t => `### ${t.name} [${t.status}]\n${t.insight}\n`).join('\n')}

---

## 3. Fast-Growing Market Topics & Velocity
${(reportData.fastGrowingTopics || []).map(f => `- **${f.topic}** (${f.growthRate || 'Active'}): ${f.drivers}`).join('\n')}

---

## 4. Consumer Interest Patterns
${(reportData.consumerInterestPatterns || []).map(p => `- ${p}`).join('\n')}

---

## 5. Competitor Strategic Movements
${(reportData.competitorActivitySummaries || []).map(c => `- ${c}`).join('\n')}

---

## 6. Strategic Commercial Opportunities
${(reportData.strategicOpportunities || []).map((o, i) => `${i + 1}. ${o}`).join('\n')}

---

## 7. Potential Market & Regulatory Risks
${(reportData.potentialMarketRisks || []).map(r => `- ⚠️ ${r}`).join('\n')}

---

## 8. Strategic Conclusion
${reportData.conclusion || 'Continue real-time monitoring across active market vectors.'}
    `.trim();

    const createdReport = await Report.create({
      title: reportData.title || `Live Market Intelligence Brief - ${new Date().toLocaleDateString()}`,
      reportType: 'comprehensive',
      generatedContent: markdownContent,
      structuredData: reportData,
      generatedAt: new Date(),
      generatedBy: req.user?.name || 'Market Analyst',
      metadata: {
        totalSignals: signals.length,
        totalTrends: trends.length,
        emergingCount: trends.filter(t => t.trendStatus === 'NEW').length,
        strengtheningCount: trends.filter(t => t.trendStatus === 'STRENGTHENING').length
      }
    });

    return res.status(201).json({
      message: 'AI Market Report successfully generated and saved.',
      report: createdReport
    });
  } catch (error) {
    console.error('[ReportController.generateReport] Error:', error);
    return res.status(500).json({ error: 'Failed to generate AI market report.' });
  }
};

exports.getReports = async (req, res) => {
  try {
    const reports = await Report.find({}, { generatedAt: -1 });
    return res.json(reports);
  } catch (error) {
    console.error('[ReportController.getReports] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve reports.' });
  }
};

exports.getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found.' });
    }
    return res.json(report);
  } catch (error) {
    console.error('[ReportController.getReportById] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve report.' });
  }
};

exports.exportReport = async (req, res) => {
  try {
    const { id } = req.params;
    const format = String(req.query.format || 'md').toLowerCase();
    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    const safeName = report.title.replace(/[^a-zA-Z0-9_-]/g, '_');

    if (format === 'html') {
      const escapedBody = String(report.generatedContent || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/^# (.*)$/gm, '<h1>$1</h1>')
        .replace(/^## (.*)$/gm, '<h2>$1</h2>')
        .replace(/^### (.*)$/gm, '<h3>$1</h3>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br/>');

      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${report.title}</title><style>body{font-family:Inter,system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 24px;color:#0f172a;line-height:1.6}h1{color:#dc2626;border-bottom:2px solid #fecaca;padding-bottom:8px}h2{margin-top:24px;color:#991b1b}</style></head><body>${escapedBody}</body></html>`;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}.html"`);
      return res.send(html);
    }

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.md"`);
    return res.send(report.generatedContent || '');
  } catch (error) {
    return res.status(500).json({ error: 'Failed to export report.' });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    const { id } = req.params;
    await Report.findByIdAndDelete(id);
    return res.json({ message: 'Report deleted successfully.' });
  } catch (error) {
    console.error('[ReportController.deleteReport] Error:', error);
    return res.status(500).json({ error: 'Failed to delete report.' });
  }
};
