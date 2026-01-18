import { Spinner } from 'react-bootstrap';

const LoadingSpinner = ({ size = 'md', variant = 'primary', text = 'Loading...' }) => {
    const sizes = {
        sm: { width: '1rem', height: '1rem' },
        md: { width: '2rem', height: '2rem' },
        lg: { width: '3rem', height: '3rem' }
    };

    return (
        <div className="text-center py-4">
            <Spinner
                animation="border"
                variant={variant}
                style={sizes[size]}
                role="status"
            >
                <span className="visually-hidden">{text}</span>
            </Spinner>
            {text && <p className="mt-2 text-muted">{text}</p>}
        </div>
    );
};

export default LoadingSpinner;
