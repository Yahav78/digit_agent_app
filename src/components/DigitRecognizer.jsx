import React, { useRef, useState, useEffect } from 'react';
import './DigitRecognizer.css';

const DigitRecognizer = () => {
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState(null);

    // Initialize canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        // Fill with white background initially
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Set drawing properties
        ctx.lineWidth = 25;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'black';
    }, []);

    const startDrawing = (e) => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const { offsetX, offsetY } = getCoordinates(e);

        ctx.beginPath();
        ctx.moveTo(offsetX, offsetY);
        setIsDrawing(true);
    };

    const draw = (e) => {
        if (!isDrawing) return;

        const { offsetX, offsetY } = getCoordinates(e);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        ctx.lineTo(offsetX, offsetY);
        ctx.stroke();
    };

    const stopDrawing = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.closePath();
        setIsDrawing(false);
    };

    const getCoordinates = (e) => {
        const canvas = canvasRef.current;
        // Handle touch events
        if (e.touches && e.touches.length > 0) {
            const rect = canvas.getBoundingClientRect();
            return {
                offsetX: e.touches[0].clientX - rect.left,
                offsetY: e.touches[0].clientY - rect.top
            };
        }
        // Handle mouse events
        return {
            offsetX: e.nativeEvent.offsetX,
            offsetY: e.nativeEvent.offsetY
        };
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setPrediction(null);
        setError(null);
    };

    const predictDigit = async () => {
        const canvas = canvasRef.current;

        setLoading(true);
        setLoadingMessage("Thinking...");
        setError(null);
        setPrediction(null);

        // Timer to update message for cold starts
        const coldStartTimer = setTimeout(() => {
            setLoadingMessage("Waking up the server (this might take up to a minute)... / מעיר את השרת, זה עשוי לקחת קצת זמן...");
        }, 3000);

        canvas.toBlob(async (blob) => {
            const formData = new FormData();
            formData.append('file', blob, 'digit.png');

            try {
                const response = await fetch('https://digit-agent.onrender.com/predict', {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    throw new Error('Failed to predict digit');
                }

                const data = await response.json();
                setPrediction(data);
            } catch (err) {
                console.error("Error predicting digit:", err);
                setError("Could not connect to the backend. Please try again.");
            } finally {
                clearTimeout(coldStartTimer);
                setLoading(false);
            }
        }, 'image/png');
    };

    return (
        <div className="digit-recognizer-container">
            <h2 className="title">Digit Recognizer</h2>

            <div className="canvas-wrapper">
                <canvas
                    ref={canvasRef}
                    width={300}
                    height={300}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                />
            </div>

            <div className="controls">
                <button onClick={clearCanvas} className="btn btn-secondary" disabled={loading}>
                    Clear Canvas
                </button>
                <button onClick={predictDigit} className="btn btn-primary" disabled={loading}>
                    {loading ? 'Processing...' : 'Predict Digit'}
                </button>
            </div>

            {loading && (
                <div className="loading-message" style={{ marginTop: '1rem', color: '#6b7280', fontStyle: 'italic', textAlign: 'center' }}>
                    {loadingMessage}
                </div>
            )}

            {error && <div className="error-message" style={{ color: 'red', marginTop: '1rem' }}>{error}</div>}

            {prediction && (
                <div className="result-area">
                    <div className="prediction-text">I think it's a:</div>
                    <span className="digit">{prediction.predicted_digit}</span>
                    <div className="confidence">Confidence: {prediction.confidence}</div>
                </div>
            )}
        </div>
    );
};

export default DigitRecognizer;
