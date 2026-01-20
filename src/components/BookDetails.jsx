import React from 'react';
import { useLocation } from 'wouter';
import { booksData } from '../data';

import { motion } from 'framer-motion';

export default function BookDetails({ id, onBack, direction }) {
    const [, setLocation] = useLocation();
    const containerRef = React.useRef();
    const lastScrollTime = React.useRef(0);

    const bookData = booksData.find(b => String(b.id) === id);
    const activeIndex = booksData.findIndex(b => String(b.id) === id);

    const handleWheel = (e) => {
        const container = containerRef.current;
        if (!container) return;

        const { scrollTop, scrollHeight, clientHeight } = container;
        const isAtBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 2; // Tolerance
        const isAtTop = scrollTop < 2;

        const now = Date.now();
        if (now - lastScrollTime.current < 1000) return; // Debounce

        if (e.deltaY > 0 && isAtBottom) {
            // Scroll Down & At Bottom -> Next Book
            if (activeIndex < booksData.length - 1) {
                setLocation(`/details/${booksData[activeIndex + 1].id}`);
                lastScrollTime.current = now;
            }
        } else if (e.deltaY < 0 && isAtTop) {
            // Scroll Up & At Top -> Previous Book
            if (activeIndex > 0) {
                setLocation(`/details/${booksData[activeIndex - 1].id}`);
                lastScrollTime.current = now;
            }
        }
    };

    // Handle initial scroll position and animation
    React.useLayoutEffect(() => {
        if (containerRef.current) {
            if (direction === 'prev') {
                // If coming from next book (scrolling up), start at bottom
                containerRef.current.scrollTop = containerRef.current.scrollHeight;
            } else {
                // If coming from prev book (scrolling down) or first load, start at top
                containerRef.current.scrollTop = 0;
            }
        }
    }, [id, direction]);

    if (!bookData) return null;

    const variants = {
        enter: (direction) => ({
            y: direction === 'next' ? '100%' : '-100%',
            opacity: 0,
        }),
        center: {
            y: 0,
            opacity: 1,
            transition: {
                y: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 }
            }
        },
        exit: (direction) => ({
            y: direction === 'next' ? '-100%' : '100%',
            opacity: 0,
            transition: {
                y: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 }
            }
        })
    };

    return (
        <motion.div
            key={id}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            ref={containerRef}
            onWheel={handleWheel}
            style={{
                width: '100vw',
                height: '100vh',
                position: 'absolute',
                top: 0,
                left: 0,
                pointerEvents: 'auto', // Enable pointer events for scrolling
                overflowY: 'auto',
                overflowX: 'hidden',
                zIndex: 10,
                background: 'transparent' // Transparent to show dynamic background
            }}>

            {/* Back to Library Button (Top Right) */}
            <button
                onClick={onBack}
                style={{
                    position: 'absolute',
                    top: 40,
                    right: 40,
                    zIndex: 20,
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.2)',
                    padding: '10px 20px',
                    borderRadius: '30px',
                    color: 'white',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    opacity: 0.8,
                    transition: 'all 0.2s',
                    pointerEvents: 'auto',
                    fontWeight: 500,
                    letterSpacing: '1px',
                    textTransform: 'uppercase'
                }}
                onMouseEnter={(e) => {
                    e.target.style.opacity = 1;
                    e.target.style.background = 'rgba(255,255,255,0.1)';
                    e.target.style.borderColor = 'rgba(255,255,255,0.5)';
                }}
                onMouseLeave={(e) => {
                    e.target.style.opacity = 0.8;
                    e.target.style.background = 'transparent';
                    e.target.style.borderColor = 'rgba(255,255,255,0.2)';
                }}
            >
                Back to Library
            </button>

            {/* Main Hero Section */}
            <div style={{ display: 'flex', flexDirection: 'row', minHeight: '200vh', position: 'relative' }}>

                {/* Left side: Spacer for 3D Book */}
                <div style={{ flex: 1, position: 'relative', height: '100vh' }}>
                    <button
                        onClick={onBack}
                        style={{
                            position: 'absolute',
                            top: 40,
                            left: 40,
                            zIndex: 20,
                            background: 'transparent',
                            border: 'none',
                            color: 'white',
                            fontSize: '1.5rem',
                            cursor: 'pointer',
                            opacity: 0.7,
                            transition: 'opacity 0.2s',
                            pointerEvents: 'auto'
                        }}
                        onMouseEnter={(e) => e.target.style.opacity = 1}
                        onMouseLeave={(e) => e.target.style.opacity = 0.7}
                    >
                        ←
                    </button>
                </div>

                {/* Right side: Details */}
                <div style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: '80px',
                    color: '#e5e5e5',
                    zIndex: 1,
                    pointerEvents: 'auto' // Enable interaction for this section
                }}>
                    <h2 style={{
                        fontFamily: 'serif',
                        fontSize: '3.5rem',
                        margin: '0 0 10px 0',
                        lineHeight: 1.1,
                        color: bookData.textColor || '#f0f0f0'
                    }}>
                        {bookData.title}
                    </h2>
                    <h3 style={{
                        fontSize: '1.5rem',
                        fontWeight: 400,
                        margin: '0 0 30px 0',
                        color: bookData.textColor || '#888',
                        fontStyle: 'italic'
                    }}>
                        {bookData.author}
                    </h3>

                    <div style={{ width: '60px', height: '1px', background: '#444', marginBottom: '30px' }}></div>

                    <p style={{
                        fontSize: '1.1rem',
                        lineHeight: 1.6,
                        color: bookData.textColor || '#ccc',
                        maxWidth: '500px',
                        marginBottom: '40px'
                    }}>
                        {bookData.description}
                    </p>

                    {!bookData.detailsImage && (
                        <div style={{ marginBottom: '40px' }}>
                            <button
                                onClick={() => setLocation(`/read/${id}`)}
                                style={{
                                    padding: '12px 24px',
                                    background: bookData.color,
                                    color: bookData.textColor || '#f0f0f0',
                                    border: `1px solid ${bookData.textColor || '#f0f0f0'}`,
                                    borderRadius: '4px',
                                    fontSize: '0.9rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.transform = 'scale(1.05)';
                                    e.target.style.background = bookData.textColor || '#f0f0f0';
                                    e.target.style.color = bookData.color;
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.transform = 'scale(1)';
                                    e.target.style.background = bookData.color;
                                    e.target.style.color = bookData.textColor || '#f0f0f0';
                                }}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
                                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                                </svg>
                                Read
                            </button>
                        </div>
                    )}

                    <div style={{ marginTop: '30px', color: bookData.textColor || '#aaa', fontSize: '1rem', lineHeight: 1.8, maxWidth: '600px' }}>
                        <p style={{ marginBottom: '20px' }}>
                            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.
                        </p>
                        <p style={{ marginBottom: '20px' }}>
                            Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.
                        </p>
                        <p>
                            Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem.
                        </p>
                    </div>

                    {bookData.detailsImage && (
                        <div style={{
                            marginTop: '40px',
                            marginBottom: '20px',
                            width: 'fit-content',
                            border: `1px solid ${bookData.textColor || 'rgba(255,255,255,0.1)'}`,
                            padding: '10px',
                            borderRadius: '12px',
                            background: 'rgba(0,0,0,0.2)',
                            position: 'relative'
                        }}>
                            <button
                                onClick={() => setLocation(`/read/${id}`)}
                                style={{
                                    position: 'absolute',
                                    top: '20px',
                                    right: '20px',
                                    padding: '12px 24px',
                                    background: bookData.color,
                                    color: bookData.textColor || '#f0f0f0',
                                    border: `1px solid ${bookData.textColor || '#f0f0f0'}`,
                                    borderRadius: '4px',
                                    fontSize: '0.9rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    zIndex: 10
                                }}
                                onMouseEnter={(e) => {
                                    e.target.style.transform = 'scale(1.05)';
                                    e.target.style.background = bookData.textColor || '#f0f0f0';
                                    e.target.style.color = bookData.color;
                                }}
                                onMouseLeave={(e) => {
                                    e.target.style.transform = 'scale(1)';
                                    e.target.style.background = bookData.color;
                                    e.target.style.color = bookData.textColor || '#f0f0f0';
                                }}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
                                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                                </svg>
                                Read
                            </button>
                            <img
                                src={bookData.detailsImage}
                                alt="Detail"
                                style={{
                                    maxWidth: '350px',
                                    display: 'block',
                                    borderRadius: '4px',
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>


        </motion.div>
    );
}
