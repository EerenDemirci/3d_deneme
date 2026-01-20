import React from 'react';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence } from 'framer-motion';
import { useRoute, useLocation } from 'wouter';
import Experience from './components/Experience';
import MagazineViewer from './components/MagazineViewer';
import BookDetails from './components/BookDetails';
import { booksData } from './data';

function App() {
    const [match, params] = useRoute('/read/:id');
    const [location, setLocation] = useLocation();

    // Check if we are in details view
    const isDetails = location.startsWith('/details/');
    const detailsId = isDetails ? location.split('/')[2] : null;

    // Find active book color
    const activeBook = detailsId ? booksData.find(b => String(b.id) === detailsId) : null;
    const backgroundColor = activeBook ? activeBook.color : '#1a1a1a';

    const [direction, setDirection] = React.useState('next');
    const prevIdRef = React.useRef(null);

    React.useEffect(() => {
        if (detailsId && prevIdRef.current && detailsId !== prevIdRef.current) {
            const prevIndex = booksData.findIndex(b => String(b.id) === prevIdRef.current);
            const currentIndex = booksData.findIndex(b => String(b.id) === detailsId);
            setDirection(currentIndex > prevIndex ? 'next' : 'prev');
        }
        prevIdRef.current = detailsId;
    }, [detailsId]);

    if (match) {
        return <MagazineViewer id={params.id} onBack={() => setLocation(`/details/${params.id}`)} />;
    }

    return (
        <>
            <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 1000, pointerEvents: 'none' }}>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600, color: '#fff' }}>3D PRESS</h1>
            </div>

            {/* Dynamic Background */}
            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: -1,
                background: backgroundColor,
                transition: 'background 1s ease',
            }}>
                {/* Overlay to make it pastel/lighter/darker as needed */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    background: isDetails ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.8)', // Transparent in details, dark in library
                    transition: 'background 1s ease'
                }} />
            </div>

            {/* Persistent 3D Scene */}
            <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
                <Canvas shadows camera={{ position: [0, 0, 6], fov: 35 }}>
                    <Experience />
                </Canvas>
            </div>

            {/* UI Overlays */}
            <AnimatePresence mode="wait">
                {isDetails && (
                    <BookDetails
                        key={detailsId}
                        id={detailsId}
                        onBack={() => setLocation('/')}
                        direction={direction}
                    />
                )}
            </AnimatePresence>

            {/* Library UI Hints */}
            {!isDetails && (
                <div style={{
                    position: 'absolute',
                    bottom: 40,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    color: 'rgba(255,255,255,0.5)',
                    fontSize: '0.9rem',
                    pointerEvents: 'none'
                }}>
                    Scroll to explore • Click to read
                </div>
            )}
        </>
    );
}

export default App;
