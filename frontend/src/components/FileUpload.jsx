import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card } from 'react-bootstrap';
import { FaCloudUploadAlt } from 'react-icons/fa';

const FileUpload = ({ onFileSelect, accept = {}, maxSize = 5242880, multiple = false }) => {
    const onDrop = useCallback((acceptedFiles) => {
        if (acceptedFiles && acceptedFiles.length > 0) {
            onFileSelect(multiple ? acceptedFiles : acceptedFiles[0]);
        }
    }, [onFileSelect, multiple]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept,
        maxSize,
        multiple
    });

    return (
        <Card
            {...getRootProps()}
            className={`text-center p-4 ${isDragActive ? 'border-primary bg-light' : 'border-secondary'}`}
            style={{ cursor: 'pointer', borderStyle: 'dashed', borderWidth: '2px' }}
        >
            <input {...getInputProps()} />
            <FaCloudUploadAlt size={50} className="text-primary mb-3" />
            {isDragActive ? (
                <p className="mb-0">Drop the files here...</p>
            ) : (
                <>
                    <p className="mb-1">Drag & drop files here, or click to select</p>
                    <small className="text-muted">
                        Max size: {(maxSize / 1024 / 1024).toFixed(0)}MB
                    </small>
                </>
            )}
        </Card>
    );
};

export default FileUpload;
