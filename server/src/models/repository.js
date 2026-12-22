const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const { getDBState, getStoredData, saveStoredData } = require('../config/db');
const {
  UserSchema,
  SourceSchema,
  SignalSchema,
  TrendSchema,
  ReportSchema,
  CompetitorSchema,
  MementoSchema,
  ScanRunSchema,
  AlertRuleSchema,
  AlertEventSchema,
  ScheduleConfigSchema,
  AgentSessionSchema
} = require('./schemas');

// Register Mongoose models safely
const MongooseModels = {
  User: mongoose.models.User || mongoose.model('User', UserSchema),
  Source: mongoose.models.Source || mongoose.model('Source', SourceSchema),
  Signal: mongoose.models.Signal || mongoose.model('Signal', SignalSchema),
  Trend: mongoose.models.Trend || mongoose.model('Trend', TrendSchema),
  Report: mongoose.models.Report || mongoose.model('Report', ReportSchema),
  Competitor: mongoose.models.Competitor || mongoose.model('Competitor', CompetitorSchema),
  Memento: mongoose.models.Memento || mongoose.model('Memento', MementoSchema),
  ScanRun: mongoose.models.ScanRun || mongoose.model('ScanRun', ScanRunSchema),
  AlertRule: mongoose.models.AlertRule || mongoose.model('AlertRule', AlertRuleSchema),
  AlertEvent: mongoose.models.AlertEvent || mongoose.model('AlertEvent', AlertEventSchema),
  ScheduleConfig: mongoose.models.ScheduleConfig || mongoose.model('ScheduleConfig', ScheduleConfigSchema),
  AgentSession: mongoose.models.AgentSession || mongoose.model('AgentSession', AgentSessionSchema)
};

function compareValues(a, b) {
  if (a instanceof Date || b instanceof Date || (typeof a === 'string' && !Number.isNaN(Date.parse(a)) && /^\d{4}-\d{2}-\d{2}/.test(a))) {
    return new Date(a).getTime() - new Date(b).getTime();
  }
  return a > b ? 1 : a < b ? -1 : 0;
}

// Generic JSON store matcher with operator support
function matchQuery(item, query = {}) {
  if (!query || Object.keys(query).length === 0) return true;
  for (const [key, val] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(val)) {
      const matchedAny = val.some(subQuery => matchQuery(item, subQuery));
      if (!matchedAny) return false;
      continue;
    }
    if (key === '_id' || key === 'id') {
      const targetId = String(val);
      const itemId = String(item._id || item.id);
      if (itemId !== targetId) return false;
      continue;
    }
    if (val && typeof val === 'object' && !(val instanceof Date)) {
      const fieldVal = item[key];
      if ('$in' in val) {
        if (!Array.isArray(val.$in)) return false;
        if (Array.isArray(fieldVal)) {
          if (!fieldVal.some(v => val.$in.includes(v))) return false;
        } else if (!val.$in.includes(fieldVal)) {
          return false;
        }
      } else if ('$regex' in val) {
        const regex = new RegExp(val.$regex, val.$options || 'i');
        if (Array.isArray(fieldVal)) {
          if (!fieldVal.some(v => regex.test(String(v || '')))) return false;
        } else if (!regex.test(String(fieldVal || ''))) {
          return false;
        }
      } else if ('$ne' in val) {
        if (fieldVal === val.$ne) return false;
      } else {
        if ('$gte' in val && (fieldVal === undefined || fieldVal === null || compareValues(fieldVal, val.$gte) < 0)) return false;
        if ('$gt' in val && (fieldVal === undefined || fieldVal === null || compareValues(fieldVal, val.$gt) <= 0)) return false;
        if ('$lte' in val && (fieldVal === undefined || fieldVal === null || compareValues(fieldVal, val.$lte) > 0)) return false;
        if ('$lt' in val && (fieldVal === undefined || fieldVal === null || compareValues(fieldVal, val.$lt) >= 0)) return false;
      }
    } else if (item[key] !== val) {
      return false;
    }
  }
  return true;
}

// Factory to create a unified Model API
function createUnifiedModel(modelName, collectionKey) {
  const MongooseModel = MongooseModels[modelName];

  return {
    isMongoose: () => getDBState().isMongoose,
    rawMongoose: MongooseModel,

    async find(query = {}, sort = null, limit = null) {
      if (getDBState().isMongoose) {
        let q = MongooseModel.find(query);
        if (sort) q = q.sort(sort);
        if (limit) q = q.limit(limit);
        return await q.lean().exec();
      }

      const data = getStoredData();
      let list = (data[collectionKey] || []).filter(item => matchQuery(item, query));

      if (sort) {
        const [sortKey, sortDir] = Object.entries(sort)[0] || [];
        if (sortKey) {
          const dir = sortDir === -1 || sortDir === 'desc' ? -1 : 1;
          list.sort((a, b) => compareValues(a[sortKey] ?? '', b[sortKey] ?? '') * dir);
        }
      }

      if (limit && limit > 0) {
        list = list.slice(0, limit);
      }
      return list;
    },

    async findOne(query = {}) {
      if (getDBState().isMongoose) {
        return await MongooseModel.findOne(query).lean().exec();
      }
      const data = getStoredData();
      return (data[collectionKey] || []).find(item => matchQuery(item, query)) || null;
    },

    async findById(id) {
      if (getDBState().isMongoose) {
        return await MongooseModel.findById(id).lean().exec();
      }
      const data = getStoredData();
      return (data[collectionKey] || []).find(item => String(item._id || item.id) === String(id)) || null;
    },

    async create(doc) {
      if (getDBState().isMongoose) {
        const created = await MongooseModel.create(doc);
        return created.toObject ? created.toObject() : created;
      }
      const data = getStoredData();
      if (!data[collectionKey]) data[collectionKey] = [];
      const newDoc = {
        _id: doc._id || uuidv4(),
        createdAt: doc.createdAt || new Date().toISOString(),
        ...doc
      };
      data[collectionKey].push(newDoc);
      saveStoredData(data);
      return newDoc;
    },

    async insertMany(docs) {
      if (getDBState().isMongoose) {
        const created = await MongooseModel.insertMany(docs);
        return created.map(d => (d.toObject ? d.toObject() : d));
      }
      const data = getStoredData();
      if (!data[collectionKey]) data[collectionKey] = [];
      const created = docs.map(doc => ({
        _id: doc._id || uuidv4(),
        createdAt: doc.createdAt || new Date().toISOString(),
        ...doc
      }));
      data[collectionKey].push(...created);
      saveStoredData(data);
      return created;
    },

    async findByIdAndUpdate(id, updates, options = { new: true }) {
      if (getDBState().isMongoose) {
        return await MongooseModel.findByIdAndUpdate(id, updates, { ...options, lean: true }).exec();
      }
      const data = getStoredData();
      const list = data[collectionKey] || [];
      const index = list.findIndex(item => String(item._id || item.id) === String(id));
      if (index === -1) return null;

      const updated = {
        ...list[index],
        ...updates,
        _id: list[index]._id,
        lastUpdatedAt: updates.lastUpdatedAt || new Date().toISOString()
      };
      list[index] = updated;
      saveStoredData(data);
      return updated;
    },

    async findOneAndUpdate(query, updates, options = { new: true, upsert: false }) {
      if (getDBState().isMongoose) {
        return await MongooseModel.findOneAndUpdate(query, updates, { ...options, lean: true }).exec();
      }
      const data = getStoredData();
      const list = data[collectionKey] || [];
      const index = list.findIndex(item => matchQuery(item, query));
      if (index === -1) {
        if (options && options.upsert) {
          const newDoc = {
            _id: uuidv4(),
            ...query,
            ...updates,
            createdAt: new Date().toISOString()
          };
          list.push(newDoc);
          saveStoredData(data);
          return newDoc;
        }
        return null;
      }
      const updated = {
        ...list[index],
        ...updates,
        _id: list[index]._id
      };
      list[index] = updated;
      saveStoredData(data);
      return updated;
    },

    async findByIdAndDelete(id) {
      if (getDBState().isMongoose) {
        return await MongooseModel.findByIdAndDelete(id).lean().exec();
      }
      const data = getStoredData();
      const list = data[collectionKey] || [];
      const index = list.findIndex(item => String(item._id || item.id) === String(id));
      if (index === -1) return null;
      const removed = list.splice(index, 1)[0];
      saveStoredData(data);
      return removed;
    },

    async countDocuments(query = {}) {
      if (getDBState().isMongoose) {
        return await MongooseModel.countDocuments(query).exec();
      }
      const data = getStoredData();
      return (data[collectionKey] || []).filter(item => matchQuery(item, query)).length;
    },

    async deleteMany(query = {}) {
      if (getDBState().isMongoose) {
        return await MongooseModel.deleteMany(query).exec();
      }
      const data = getStoredData();
      if (!data[collectionKey]) return { deletedCount: 0 };
      const prevLen = data[collectionKey].length;
      data[collectionKey] = data[collectionKey].filter(item => !matchQuery(item, query));
      saveStoredData(data);
      return { deletedCount: prevLen - data[collectionKey].length };
    }
  };
}

module.exports = {
  User: createUnifiedModel('User', 'users'),
  Source: createUnifiedModel('Source', 'sources'),
  Signal: createUnifiedModel('Signal', 'signals'),
  Trend: createUnifiedModel('Trend', 'trends'),
  Report: createUnifiedModel('Report', 'reports'),
  Competitor: createUnifiedModel('Competitor', 'competitors'),
  Memento: createUnifiedModel('Memento', 'memento'),
  ScanRun: createUnifiedModel('ScanRun', 'scanRuns'),
  AlertRule: createUnifiedModel('AlertRule', 'alertRules'),
  AlertEvent: createUnifiedModel('AlertEvent', 'alertEvents'),
  ScheduleConfig: createUnifiedModel('ScheduleConfig', 'scheduleConfigs'),
  AgentSession: createUnifiedModel('AgentSession', 'agentSessions')
};
