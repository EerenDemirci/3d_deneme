import React, { useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ScrollControls, Scroll, useScroll, Environment, Float, Html } from '@react-three/drei';
import { Book } from './Book';

const booksData = [
    { id: 1, title: "Design Systems", color: "#E63946" },
    { id: 2, title: "Modern React", color: "#F4A261" },
    { id: 3, title: "Three.js Journey", color: "#2A9D8F" },
    { id: 4, title: "The Art of Code", color: "#264653" },
    { id: 5, title: "Digital Garden", color: "#8D99AE" },
    { id: 6, title: "Creative Web", color: "#EF233C" },
    { id: 7, title: "Future Interfaces", color: "#D90429" },
    { id: 8, title: "WebGL Magic", color: "#457B9D" },
];

function LibraryScene({ onSelect }) {
    const scroll = useScroll();

    useFrame((state, delta) => {
        // Optional: Add global parallax
    });

    return (
        <group>
            {booksData.map((book, i) => {
                // Start lower to create top spacing
                // y = 0 is roughly center. Let's start a bit lower so the first book isn't at the very top.
                const startY = 0;
                const gap = 0.8; // Increased gap slightly for better separation
                const y = startY - (i * gap);

                return (
                    <Float key={book.id} speed={2} rotationIntensity={0.1} floatIntensity={0.2}>
                        <Book
                            id={book.id}
                            color={book.color}
                            position={[0, y, 0]}
                            rotation={[Math.PI / 2, 0, 0]}
                            onClick={onSelect}
                        />
                    </Float>
                );
            })}
        </group>
    );
}

export default function Library({ onSelect }) {
    return (
        <div style={{ width: '100vw', height: '100vh', background: '#111' }}>
            <Canvas shadows camera={{ position: [0, 0, 6], fov: 35 }}>
                <ambientLight intensity={0.5} />
                <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} shadow-mapSize={2048} castShadow />
                <Environment preset="city" />

                {/* Changed to vertical scroll */}
                <ScrollControls pages={3} damping={0.2} horizontal={false}>
                    {/* 
             We can use <Scroll> html to add text overlays if needed.
             For now, we just put the 3D scene inside.
           */}
                    <Scroll>
                        <LibraryScene onSelect={onSelect} />
                    </Scroll>
                </ScrollControls>
            </Canvas>

            <div style={{
                position: 'absolute',
                bottom: 40,
                left: '50%',
                transform: 'translateX(-50%)',
                color: 'rgba(255,255,255,0.5)',
                fontSize: '0.9rem'
            }}>
                Scroll to explore • Click to read
            </div>
        </div>
    );
}
