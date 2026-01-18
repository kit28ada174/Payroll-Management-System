import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(uploadsDir, req.uploadType || 'documents');

        // Create subdirectory if it doesn't exist
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }

        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext).replace(/\s+/g, '-');
        cb(null, `${name}-${uniqueSuffix}${ext}`);
    }
});

// File filter
const fileFilter = (req, file, cb) => {
    // Allowed file types
    const allowedTypes = {
        images: /jpeg|jpg|png|gif|webp/,
        documents: /pdf|doc|docx|xls|xlsx|txt/,
        all: /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|txt/
    };

    const ext = path.extname(file.originalname).toLowerCase().substring(1);
    const filterType = req.fileFilterType || 'all';

    if (allowedTypes[filterType].test(ext)) {
        cb(null, true);
    } else {
        cb(new Error(`Only ${filterType} files are allowed`), false);
    }
};

// Create multer instance
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

// Middleware to set upload type
export const setUploadType = (type) => (req, res, next) => {
    req.uploadType = type;
    next();
};

// Middleware to set file filter type
export const setFileFilterType = (type) => (req, res, next) => {
    req.fileFilterType = type;
    next();
};

// Export upload middleware
export const uploadSingle = (fieldName) => upload.single(fieldName);
export const uploadMultiple = (fieldName, maxCount = 10) => upload.array(fieldName, maxCount);
export const uploadFields = (fields) => upload.fields(fields);

// Delete file helper
export const deleteFile = (filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Delete file error:', error);
        return false;
    }
};

// Get file URL helper
export const getFileUrl = (req, filename, type = 'documents') => {
    return `${req.protocol}://${req.get('host')}/uploads/${type}/${filename}`;
};

export default upload;
