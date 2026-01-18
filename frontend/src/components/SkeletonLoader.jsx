import React from 'react';

const SkeletonLoader = ({ type = 'table', rows = 5 }) => {
    if (type === 'table') {
        return (
            <div className="table-responsive">
                <table className="table">
                    <thead>
                        <tr>
                            {[...Array(5)].map((_, i) => (
                                <th key={i}>
                                    <div className="skeleton" style={{ height: '20px', width: '100%' }}></div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {[...Array(rows)].map((_, rowIndex) => (
                            <tr key={rowIndex}>
                                {[...Array(5)].map((_, colIndex) => (
                                    <td key={colIndex}>
                                        <div className="skeleton" style={{ height: '16px', width: '90%' }}></div>
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    if (type === 'card') {
        return (
            <div className="row g-3">
                {[...Array(rows)].map((_, i) => (
                    <div key={i} className="col-md-6 col-lg-3">
                        <div className="card">
                            <div className="card-body">
                                <div className="skeleton mb-2" style={{ height: '20px', width: '60%' }}></div>
                                <div className="skeleton" style={{ height: '32px', width: '40%' }}></div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="skeleton" style={{ height: '200px', width: '100%' }}></div>
    );
};

export default SkeletonLoader;
