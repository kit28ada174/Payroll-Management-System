import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
    action: {
        type: String,
        required: true,
        enum: ['CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'LOCK', 'LOGIN', 'LOGOUT']
    },
    entity: {
        type: String,
        required: true,
        enum: ['User', 'Employee', 'SalaryStructure', 'Payroll', 'Auth']
    },
    entityId: {
        type: mongoose.Schema.Types.ObjectId
    },
    performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    changes: {
        type: mongoose.Schema.Types.Mixed
    },
    ipAddress: String,
    userAgent: String,
    description: String
}, {
    timestamps: true
});

// Index for faster queries
auditLogSchema.index({ entity: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ performedBy: 1, createdAt: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
