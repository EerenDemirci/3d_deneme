import React, { useEffect, useState, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { Environment, ScrollControls, Scroll, useScroll } from '@react-three/drei';
import { useLocation, useRoute } from 'wouter';
import { easing } from 'maath';
import { Book } from './Book';
import * as THREE from 'three';

import { booksData } from '../data';

function LibraryScene({ activeId, onSelect }) {
    const scroll = useScroll();
    const { width, height } = useThree((state) => state.viewport);
    const activeIndex = booksData.findIndex(b => String(b.id) === activeId);



    return (
        <group>
            {booksData.map((book, i) => (
                <AnimatedBook
                    key={book.id}
                    book={book}
                    index={i}
                    activeIndex={activeIndex}
                    activeId={activeId}
                    onSelect={onSelect}
                    scroll={scroll}
                    cover={book.cover}
                />
            ))}
        </group>
    );
}

function AnimatedBook({ book, index, activeIndex, activeId, onSelect, scroll, cover }) {
    const group = useRef();
    const [hovered, setHovered] = useState(false);

    useFrame((state, delta) => {
        const isActive = activeId === String(book.id);
        const isAnyActive = activeId !== null;

        // Target values
        let targetPosition = new THREE.Vector3();
        let targetRotation = new THREE.Euler();
        let targetScale = 1;

        if (isAnyActive) {
            // DETAIL MODE
            const diff = index - activeIndex;

            if (diff === 0) {
                // ACTIVE BOOK
                targetPosition.set(-1.5, 0, 1);

                // Mouse parallax for active book
                const mouseX = state.pointer.x;
                const mouseY = state.pointer.y;
                targetRotation.set(
                    mouseY * 0.1 + Math.PI, // Rotate 180 degrees X (Upside Down)
                    mouseX * 0.1,           // Reset Y rotation to 0 (to keep Back Face visible with X flip)
                    0
                );
                targetScale = 1.2;
            } else if (Math.abs(diff) === 1) {
                // IMMEDIATE NEIGHBORS (Previous/Next)
                // Position them just off-screen at the SAME depth as active book
                // This creates the "sliding" effect
                // diff is -1 (prev) or +1 (next)
                // We want them vertically spaced. 
                // If diff is 1 (next book), it should be BELOW (negative Y) or ABOVE?
                // Standard scroll: Next items are usually below. 
                // Let's put next item below (negative Y) so scrolling down brings it up.
                // Wait, standard web scroll: scrolling down moves content UP.
                // So next item is below.

                // However, user asked for "sliding".
                // Let's try: Next book is at Y = -10, Prev book is at Y = 10.
                targetPosition.set(-1.5, diff * -12, 1);
                targetRotation.set(0, 0.2, 0); // Same rotation as active base
                targetScale = 1.2;
            } else {
                // OTHERS (Background)
                // Keep them far away to avoid clutter
                const direction = diff > 0 ? -1 : 1; // Below or Above
                targetPosition.set(0, direction * 15, -5);
                targetRotation.set(Math.PI / 2, 0, 0);
            }
        } else {
            // LIST MODE: Standard scroll layout
            const scrollOffset = scroll.offset;
            const totalHeight = booksData.length * 1.5;

            // Current scroll position in world units
            const scrollY = scrollOffset * (scroll.pages - 1) * state.viewport.height;

            const gap = 0.5;
            const startY = -0.5;
            const y = startY - (index * gap) + scrollY;

            targetPosition.set(0, y, 0);
            targetRotation.set(Math.PI / 2, 0, -Math.PI / 2);

            if (hovered) {
                targetPosition.z += 0.2;
                targetPosition.y += 0.1;
                targetRotation.x += Math.PI / 24;
            }
        }

        // Smoothly interpolate to target
        // Use slightly different speeds for position vs rotation for organic feel
        easing.damp3(group.current.position, targetPosition, 0.4, delta);
        easing.dampE(group.current.rotation, targetRotation, 0.4, delta);
        easing.damp(group.current.scale, 'x', targetScale, 0.4, delta);
        easing.damp(group.current.scale, 'y', targetScale, 0.4, delta);
        easing.damp(group.current.scale, 'z', targetScale, 0.4, delta);
    });

    return (
        <group ref={group}>
            <Book
                id={book.id}
                color={book.color}
                cover={cover}
                enableHoverEffect={false}
                onClick={() => onSelect(book.id)}
                onPointerOver={() => !activeId && setHovered(true)}
                onPointerOut={() => setHovered(false)}
            />
        </group>
    );
}



export default function Experience() {
    const [location, setLocation] = useLocation();
    const [match, params] = useRoute('/details/:id');
    const activeId = match ? params.id : null;

    return (
        <>
            <ambientLight intensity={0.5} />
            <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} castShadow />
            <Environment preset="city" />

            <ScrollControls pages={6} damping={0.2} horizontal={false} enabled={!activeId}>
                <LibraryScene
                    activeId={activeId}
                    onSelect={(id) => setLocation(`/details/${id}`)}
                />
            </ScrollControls>
        </>
    );
}
