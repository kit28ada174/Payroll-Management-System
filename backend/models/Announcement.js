import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    targetRoles: [{
        type: String,
        enum: ['Admin', 'HR', 'Employee', 'SuperAdmin', 'All'],
        default: 'All'
    }],
    targetDepartments: [{
        type: String,
        enum: ['Engineering', 'HR', 'Finance', 'Marketing', 'Sales', 'Operations', 'IT Support', 'Management', 'All']
    }],
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Urgent'],
        default: 'Medium'
    },
    type: {
        type: String,
        enum: ['General', 'Policy', 'Event', 'Holiday', 'System Maintenance', 'Emergency', 'HR', 'Urgent', 'Maintenance'],
        default: 'General'
    },
    attachments: [{
        fileName: String,
        fileUrl: String,
        fileSize: Number,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
    publishDate: {
        type: Date,
        default: Date.now
    },
    expiryDate: Date,
    isActive: {
        type: Boolean,
        default: true
    },
    isPinned: {
        type: Boolean,
        default: false
    },
    views: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        viewedAt: {
            type: Date,
            default: Date.now
        }
    }],
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    comments: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        comment: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true
});

// Indexes
announcementSchema.index({ publishDate: -1 });
announcementSchema.index({ isActive: 1, isPinned: -1 });
announcementSchema.index({ expiryDate: 1 });

// Virtual for view count
announcementSchema.virtual('viewCount').get(function () {
    return this.views.length;
});

// Virtual for like count
announcementSchema.virtual('likeCount').get(function () {
    return this.likes.length;
});

// Method to check if user has viewed
announcementSchema.methods.hasViewed = function (userId) {
    return this.views.some(view => view.user.toString() === userId.toString());
};

// Method to add view
announcementSchema.methods.addView = function (userId) {
    if (!this.hasViewed(userId)) {
        this.views.push({ user: userId });
        return this.save();
    }
    return Promise.resolve(this);
};

// Method to toggle like
announcementSchema.methods.toggleLike = function (userId) {
    const index = this.likes.indexOf(userId);
    if (index > -1) {
        this.likes.splice(index, 1);
    } else {
        this.likes.push(userId);
    }
    return this.save();
};

const Announcement = mongoose.model('Announcement', announcementSchema);

export default Announcement;
