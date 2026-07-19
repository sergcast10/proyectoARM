const AuditLog = require('../models/AuditLog');

module.exports = function auditPlugin(schema, options) {
  schema.pre('save', async function (next) {
    if (this.isNew) {
      this._isNewDoc = true;
    } else {
      this._originalDoc = await this.constructor.findById(this._id).lean();
    }
    next();
  });

  schema.post('save', async function (doc, next) {
    try {
      if (this._isNewDoc) {
        await AuditLog.create({
          collectionName: doc.constructor.modelName,
          documentId: doc._id,
          action: 'CREATE',
          newData: doc.toObject(),
          user: doc.__user || null
        });
      } else {
        await AuditLog.create({
          collectionName: doc.constructor.modelName,
          documentId: doc._id,
          action: 'UPDATE',
          oldData: this._originalDoc,
          newData: doc.toObject(),
          user: doc.__user || null
        });
      }
    } catch (error) {
      console.error('Error saving AuditLog (save):', error);
    }
    next();
  });

  schema.pre(/(updateOne|findOneAndUpdate|updateMany)/, async function (next) {
    try {
      const docToUpdate = await this.model.findOne(this.getQuery()).lean();
      this._originalDoc = docToUpdate;
    } catch (error) {
      console.error('Error pre update:', error);
    }
    next();
  });

  schema.post(/(updateOne|findOneAndUpdate|updateMany)/, async function (result, next) {
    try {
        if (!this._originalDoc) return next();
        
        const updatedDoc = await this.model.findById(this._originalDoc._id).lean();
        
        await AuditLog.create({
          collectionName: this.model.modelName,
          documentId: this._originalDoc._id,
          action: 'UPDATE',
          oldData: this._originalDoc,
          newData: updatedDoc,
          user: this.options.__user || null
        });
    } catch (error) {
      console.error('Error saving AuditLog (update):', error);
    }
    next();
  });

  schema.pre(/(deleteOne|findOneAndDelete|deleteMany)/, async function (next) {
    try {
      this._originalDoc = await this.model.findOne(this.getQuery()).lean();
    } catch(err) {}
    next();
  });

  schema.post(/(deleteOne|findOneAndDelete|deleteMany)/, async function (result, next) {
    try {
      if(this._originalDoc) {
          await AuditLog.create({
            collectionName: this.model.modelName,
            documentId: this._originalDoc._id,
            action: 'DELETE',
            oldData: this._originalDoc,
            user: this.options.__user || null
          });
      }
    } catch(err) {}
    next();
  });
};
