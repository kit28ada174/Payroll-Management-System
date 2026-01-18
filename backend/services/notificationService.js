import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail } from './emailService.js';
import { getIO } from '../socket.js';

/**
 * Create a notification for a user
 */
export const createNotification = async (userId, title, message, type = 'System', options = {}) => {
    try {
        const notification = new Notification({
            user: userId,
            title,
            message,
            type,
            priority: options.priority || 'Medium',
            link: options.link,
            data: options.data,
            expiresAt: options.expiresAt
        });

        await notification.save();

        // Send real-time notification via Socket.io
        const io = getIO();
        if (io) {
            io.to(userId.toString()).emit('notification', {
                id: notification._id,
                title: notification.title,
                message: notification.message,
                type: notification.type,
                priority: notification.priority,
                createdAt: notification.createdAt
            });
        }

        return notification;
    } catch (error) {
        console.error('Create notification error:', error);
        throw error;
    }
};

/**
 * Create notifications for multiple users
 */
export const createBulkNotifications = async (userIds, title, message, type = 'System', options = {}) => {
    try {
        const notifications = userIds.map(userId => ({
            user: userId,
            title,
            message,
            type,
            priority: options.priority || 'Medium',
            link: options.link,
            data: options.data,
            expiresAt: options.expiresAt
        }));

        const createdNotifications = await Notification.insertMany(notifications);

        // Send real-time notifications
        const io = getIO();
        if (io) {
            userIds.forEach((userId, index) => {
                io.to(userId.toString()).emit('notification', {
                    id: createdNotifications[index]._id,
                    title,
                    message,
                    type,
                    priority: options.priority || 'Medium',
                    createdAt: createdNotifications[index].createdAt
                });
            });
        }

        return createdNotifications;
    } catch (error) {
        console.error('Create bulk notifications error:', error);
        throw error;
    }
};

/**
 * Send notification with email
 */
export const sendNotificationWithEmail = async (user, title, message, type = 'System', options = {}) => {
    try {
        // Create in-app notification
        const notification = await createNotification(user._id, title, message, type, options);

        // Send email if user email exists
        if (user.email && options.sendEmail !== false) {
            await sendEmail({
                to: user.email,
                subject: title,
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">${title}</h2>
            <p style="color: #666; line-height: 1.6;">${message}</p>
            ${options.link ? `<a href="${options.link}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px;">View Details</a>` : ''}
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
            <p style="color: #999; font-size: 12px;">This is an automated message from the Payroll Management System.</p>
          </div>
        `
            });
        }

        return notification;
    } catch (error) {
        console.error('Send notification with email error:', error);
        throw error;
    }
};

/**
 * Notify about leave status change
 */
export const notifyLeaveStatus = async (leave, status, user) => {
    const employee = await leave.populate('employee');
    const employeeUser = await employee.employee.populate('user');

    let title, message;

    if (status === 'Approved') {
        title = 'Leave Approved';
        message = `Your ${leave.leaveType} leave from ${leave.startDate.toDateString()} to ${leave.endDate.toDateString()} has been approved.`;
    } else if (status === 'Rejected') {
        title = 'Leave Rejected';
        message = `Your ${leave.leaveType} leave from ${leave.startDate.toDateString()} to ${leave.endDate.toDateString()} has been rejected. Reason: ${leave.rejectedReason}`;
    }

    return await sendNotificationWithEmail(
        employeeUser.user,
        title,
        message,
        'Leave',
        {
            priority: 'High',
            link: `/leaves/${leave._id}`,
            data: { leaveId: leave._id, status },
            sendEmail: true
        }
    );
};

/**
 * Notify about payroll generation
 */
export const notifyPayrollGenerated = async (user, payroll) => {
    return await sendNotificationWithEmail(
        user,
        'Payslip Generated',
        `Your payslip for ${payroll.month}/${payroll.year} has been generated. Net pay: ₹${payroll.netSalary.toLocaleString()}`,
        'Payroll',
        {
            priority: 'High',
            link: `/payroll/${payroll._id}`,
            data: { payrollId: payroll._id },
            sendEmail: true
        }
    );
};

/**
 * Notify about attendance regularization
 */
export const notifyAttendanceRegularized = async (user, attendance) => {
    return await createNotification(
        user._id,
        'Attendance Regularized',
        `Your attendance for ${attendance.date.toDateString()} has been regularized.`,
        'Attendance',
        {
            priority: 'Medium',
            link: `/attendance`,
            data: { attendanceId: attendance._id }
        }
    );
};

/**
 * Notify about new announcement
 */
export const notifyNewAnnouncement = async (userIds, announcement) => {
    return await createBulkNotifications(
        userIds,
        `New Announcement: ${announcement.title}`,
        announcement.content.substring(0, 100) + '...',
        'Announcement',
        {
            priority: announcement.priority,
            link: `/announcements/${announcement._id}`,
            data: { announcementId: announcement._id }
        }
    );
};

/**
 * Send birthday wishes
 */
export const sendBirthdayWishes = async (user, employee) => {
    return await sendNotificationWithEmail(
        user,
        '🎉 Happy Birthday!',
        `Dear ${employee.firstName}, wishing you a very happy birthday! Have a wonderful day ahead.`,
        'System',
        {
            priority: 'Low',
            sendEmail: true
        }
    );
};

/**
 * Notify about document expiry
 */
export const notifyDocumentExpiry = async (user, document, daysUntilExpiry) => {
    return await createNotification(
        user._id,
        'Document Expiring Soon',
        `Your ${document.type} will expire in ${daysUntilExpiry} days. Please update it.`,
        'Document',
        {
            priority: 'High',
            link: `/profile/documents`
        }
    );
};

/**
 * Universal send notification function (handles both single user and roles)
 */
export const sendNotification = async (userId, title, message, type = 'System', priority = 'Medium', link = null, roles = null) => {
    try {
        // Send to specific user
        if (userId) {
            await createNotification(userId, title, message, type, { priority, link });
        }

        // Send to roles (Admin, HR, etc.)
        if (roles && roles.length > 0) {
            const users = await User.find({ role: { $in: roles }, isActive: true });
            const userIds = users.map(u => u._id);
            if (userIds.length > 0) {
                await createBulkNotifications(userIds, title, message, type, { priority, link });
            }
        }
    } catch (error) {
        console.error('Send notification error:', error);
        // Don't throw error to avoid blocking main flow
    }
};

export default {
    createNotification,
    createBulkNotifications,
    sendNotification,
    sendNotificationWithEmail,
    notifyLeaveStatus,
    notifyPayrollGenerated,
    notifyAttendanceRegularized,
    notifyNewAnnouncement,
    sendBirthdayWishes,
    notifyDocumentExpiry
};
