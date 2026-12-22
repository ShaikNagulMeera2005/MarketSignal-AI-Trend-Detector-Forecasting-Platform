const { Memento } = require('../models/repository');
const fs = require('fs');
const path = require('path');

class MementoMemoryService {
  constructor() {
    const rawPath = process.env.MEMENTO_STORAGE_PATH || './src/data/memento_memory.json';
    this.storagePath = path.isAbsolute(rawPath)
      ? rawPath
      : path.resolve(__dirname, '..', '..', rawPath);
    this.ensureStorage();
  }

  ensureStorage() {
    const dir = path.dirname(this.storagePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.storagePath)) {
      fs.writeFileSync(this.storagePath, JSON.stringify({}, null, 2), 'utf8');
    }
  }

  getStatus() {
    return {
      configured: true,
      provider: 'Memento Persistent Historical Memory Engine',
      storagePath: this.storagePath,
      storageType: 'Database + JSON Durable Store'
    };
  }

  normalizeKey(topicName) {
    return String(topicName || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  async getTopicMemory(topicName) {
    const topicKey = this.normalizeKey(topicName);
    const dbRecord = await Memento.findOne({ topicKey });
    if (dbRecord) return dbRecord;

    try {
      const fileData = JSON.parse(fs.readFileSync(this.storagePath, 'utf8') || '{}');
      return fileData[topicKey] || null;
    } catch (err) {
      return null;
    }
  }

  async getAllMemories() {
    const dbRecords = await Memento.find({}, { lastObservedAt: -1 });
    if (dbRecords && dbRecords.length > 0) return dbRecords;

    try {
      const fileData = JSON.parse(fs.readFileSync(this.storagePath, 'utf8') || '{}');
      return Object.values(fileData);
    } catch (err) {
      return [];
    }
  }

  async clearAllFileMemory() {
    this.ensureStorage();
    fs.writeFileSync(this.storagePath, JSON.stringify({}, null, 2), 'utf8');
  }

  /**
   * Compares newly collected topic signals with historical observations in Memento.
   */
  async compareAndEvaluate(topicName, currentSignalData) {
    const topicKey = this.normalizeKey(topicName);
    const existing = await this.getTopicMemory(topicName);

    const currentMentions = currentSignalData.mentions || currentSignalData.signalCount || 1;
    const currentScore = currentSignalData.trendScore || 65;
    const currentSources = currentSignalData.sourceUrls || [];
    const currentSummary = currentSignalData.summary || '';
    const now = new Date();

    if (!existing || !existing.history || existing.history.length === 0) {
      const evaluation = {
        topicKey,
        topicName,
        status: 'NEW',
        growthRate: 0,
        historicalComparison: `First live observation recorded at ${now.toLocaleTimeString()}. Baseline established at ${currentMentions} mention(s) across ${currentSources.length || 1} source(s).`,
        isFirstObservation: true,
        previousMentions: null,
        currentMentions,
        previousScore: null,
        currentScore,
        confidenceScore: 78,
        trendDirection: 'emerging'
      };

      await this.saveObservation(topicName, {
        timestamp: now,
        mentions: currentMentions,
        trendScore: currentScore,
        status: 'NEW',
        sourceUrls: currentSources,
        aiSummary: currentSummary,
        category: currentSignalData.category || 'Technology'
      }, evaluation);

      return evaluation;
    }

    const lastObservation = existing.history[existing.history.length - 1];
    const prevMentions = lastObservation.mentions || 1;
    const prevScore = lastObservation.trendScore || 50;
    const prevDate = new Date(lastObservation.timestamp).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const diff = currentMentions - prevMentions;
    const growthRate = prevMentions > 0 ? Math.round((diff / prevMentions) * 100) : 100;

    let status = 'STABLE';
    let trendDirection = 'stable';
    let insight = '';

    if (growthRate >= 25) {
      status = 'STRENGTHENING';
      trendDirection = 'increasing';
      insight = `Momentum accelerating: observed mentions increased from ${prevMentions} (${prevDate}) to ${currentMentions} (+${growthRate}%).`;
    } else if (growthRate > -15 && growthRate < 25) {
      status = 'STABLE';
      trendDirection = 'steady';
      insight = `Velocity steady at ${currentMentions} mentions (vs. ${prevMentions} on ${prevDate}).`;
    } else if (growthRate <= -15 && growthRate > -50) {
      status = 'DECLINING';
      trendDirection = 'declining';
      insight = `Mention velocity softened by ${Math.abs(growthRate)}% from ${prevMentions} (${prevDate}) to ${currentMentions}.`;
    } else {
      status = 'FADING';
      trendDirection = 'fading';
      insight = `Sharp drop in live citations (${growthRate}% change vs. ${prevDate}).`;
    }

    const evaluation = {
      topicKey,
      topicName,
      status,
      growthRate,
      historicalComparison: insight,
      isFirstObservation: false,
      previousMentions: prevMentions,
      currentMentions,
      previousScore: prevScore,
      currentScore,
      confidenceScore: Math.min(96, 75 + existing.history.length * 4),
      trendDirection
    };

    await this.saveObservation(topicName, {
      timestamp: now,
      mentions: currentMentions,
      trendScore: currentScore,
      status,
      sourceUrls: currentSources,
      aiSummary: currentSummary,
      category: currentSignalData.category || 'Technology'
    }, evaluation);

    return evaluation;
  }

  async saveObservation(topicName, snapshot, evaluation) {
    const topicKey = this.normalizeKey(topicName);

    try {
      let record = await Memento.findOne({ topicKey });
      if (!record) {
        record = await Memento.create({
          topicKey,
          topicName,
          category: snapshot.category || 'General',
          history: [snapshot],
          firstObservedAt: snapshot.timestamp,
          lastObservedAt: snapshot.timestamp,
          currentMentions: snapshot.mentions,
          previousMentions: 0,
          velocityRate: evaluation.growthRate || 0
        });
      } else {
        const history = [...(record.history || []), snapshot].slice(-60);
        await Memento.findOneAndUpdate(
          { topicKey },
          {
            history,
            lastObservedAt: snapshot.timestamp,
            previousMentions: record.currentMentions,
            currentMentions: snapshot.mentions,
            velocityRate: evaluation.growthRate || 0
          }
        );
      }

      this.ensureStorage();
      const fileData = JSON.parse(fs.readFileSync(this.storagePath, 'utf8') || '{}');
      if (!fileData[topicKey]) {
        fileData[topicKey] = {
          topicKey,
          topicName,
          firstObservedAt: snapshot.timestamp,
          lastObservedAt: snapshot.timestamp,
          history: [snapshot]
        };
      } else {
        fileData[topicKey].lastObservedAt = snapshot.timestamp;
        fileData[topicKey].history = [...(fileData[topicKey].history || []), snapshot].slice(-60);
      }
      fs.writeFileSync(this.storagePath, JSON.stringify(fileData, null, 2), 'utf8');
    } catch (err) {
      console.error(`[MementoService] Error persisting observation for ${topicName}:`, err.message);
    }
  }

  /**
   * Computes linear-regression momentum forecast over 7, 14, and 30 days
   */
  forecastFromHistory(history = [], fallbackScore = 65, fallbackMentions = 5) {
    const points = (history || [])
      .map(h => ({
        t: new Date(h.timestamp || h.date || Date.now()).getTime(),
        mentions: Number(h.mentions || fallbackMentions),
        score: Number(h.score ?? h.trendScore ?? fallbackScore)
      }))
      .sort((a, b) => a.t - b.t);

    if (points.length < 2) {
      const latest = points[0] || { mentions: fallbackMentions, score: fallbackScore };
      return {
        dataPoints: points.length,
        reliability: 'baseline_single_point',
        dailyMentionSlope: 0,
        dailyScoreSlope: 0,
        momentum: 'baseline_establishing',
        projections: [
          { horizon: '7d', projectedMentions: latest.mentions, projectedScore: latest.score },
          { horizon: '14d', projectedMentions: latest.mentions, projectedScore: latest.score },
          { horizon: '30d', projectedMentions: latest.mentions, projectedScore: latest.score }
        ]
      };
    }

    const t0 = points[0].t;
    const msPerDay = 86400000;
    const xs = points.map((p, idx) => {
      const days = (p.t - t0) / msPerDay;
      return days > 0 ? days : idx * 0.25;
    });

    const linSlope = (ys) => {
      const n = xs.length;
      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;
      let num = 0;
      let den = 0;
      for (let i = 0; i < n; i++) {
        num += (xs[i] - meanX) * (ys[i] - meanY);
        den += (xs[i] - meanX) ** 2;
      }
      return den > 0 ? num / den : 0;
    };

    const mentionSlope = linSlope(points.map(p => p.mentions));
    const scoreSlope = Math.max(-2.5, Math.min(2.5, linSlope(points.map(p => p.score))));
    const latest = points[points.length - 1];

    const project = (days) => ({
      horizon: `${days}d`,
      projectedMentions: Math.max(1, Math.round(latest.mentions + mentionSlope * days)),
      projectedScore: Math.max(10, Math.min(100, Math.round(latest.score + scoreSlope * days)))
    });

    return {
      dataPoints: points.length,
      reliability: points.length >= 4 ? 'high' : 'moderate',
      dailyMentionSlope: Number(mentionSlope.toFixed(2)),
      dailyScoreSlope: Number(scoreSlope.toFixed(2)),
      momentum: mentionSlope > 0.3 ? 'accelerating' : mentionSlope < -0.3 ? 'decelerating' : 'steady',
      projections: [project(7), project(14), project(30)]
    };
  }

  async seedHistoricalBaselines(seedTopics) {
    for (const item of seedTopics) {
      const topicKey = this.normalizeKey(item.name);
      const existing = await this.getTopicMemory(item.name);
      if (!existing) {
        await Memento.create({
          topicKey,
          topicName: item.name,
          category: item.category || 'Technology',
          history: item.historicalObservations || [],
          firstObservedAt: item.historicalObservations?.[0]?.date || new Date(Date.now() - 30 * 86400000),
          lastObservedAt: new Date(),
          currentMentions: item.signalCount || 10,
          previousMentions: item.historicalObservations?.[0]?.mentions || 5,
          velocityRate: item.growthRate || 20
        });
      }
    }
  }
}

module.exports = new MementoMemoryService();
