import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['Leave', 'Payroll', 'Attendance', 'Announcement', 'System', 'Document', 'Performance', 'Training'],
        default: 'System'
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Urgent'],
        default: 'Medium'
    },
    read: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    link: String, // Optional link to related resource
    data: mongoose.Schema.Types.Mixed, // Additional data
    expiresAt: Date // Optional expiry for temporary notifications
}, {
    timestamps: true
});

// Indexes
notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Method to mark as read
notificationSchema.methods.markAsRead = function () {
    this.read = true;
    this.readAt = new Date();
    return this.save();
};

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
