import React, { useRef, useState, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useCursor, useTexture } from '@react-three/drei';
import { easing } from 'maath';

export function Book({
    id,
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    color = "#c0392b",
    title = "Book Title",
    cover = null,
    onClick,
    enableHoverEffect = true,
    ...props
}) {
    const group = useRef();
    const [hovered, setHovered] = useState(false);
    useCursor(hovered && enableHoverEffect);

    // Always call useTexture with a valid path to avoid hook errors. 
    // If cover is null, we just won't use the result.
    const texturePath = cover || "/karo_cover_new.jpg";
    const texture = useTexture(texturePath);

    useLayoutEffect(() => {
        if (texture) {
            texture.center.set(0.5, 0.5);
            texture.rotation = Math.PI; // Rotate 180 degrees
        }
    }, [texture]);

    useFrame((state, delta) => {
        if (!enableHoverEffect) return;

        // Hover animation: "Pull straight towards me"
        // Move significantly in Z (towards camera) and slightly in Y (lift up)
        const targetZ = position[2] + (hovered ? 1.5 : 0);
        const targetY = position[1] + (hovered ? 0.2 : 0);

        easing.damp3(
            group.current.position,
            [position[0], targetY, targetZ],
            0.15,
            delta
        );

        // Rotate slightly up to face the user (minimalist tilt)
        // "Tam tersi" -> Inverting direction. "Az eğim" -> Reducing angle.
        const targetRotationX = rotation[0] + (hovered ? Math.PI / 12 : 0);

        easing.dampE(
            group.current.rotation,
            [targetRotationX, rotation[1], rotation[2]],
            0.2, // Slightly slower/smoother
            delta
        );
    });

    return (
        <group
            ref={group}
            onClick={() => onClick && onClick(id)}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            {...props}
        >
            {/* Book Cover / Spine / Back - Simplified as a Box for now */}
            <mesh castShadow receiveShadow>
                <boxGeometry args={[1.7, 2.4, 0.05]} />
                {/* 
                    BoxGeometry materials order:
                    0: right (+x)
                    1: left (-x)
                    2: top (+y)
                    3: bottom (-y)
                    4: front (+z)
                    5: back (-z)
                */}
                <meshStandardMaterial attach="material-0" color={color} />
                <meshStandardMaterial attach="material-1" color={color} />
                <meshStandardMaterial attach="material-2" color={color} />
                <meshStandardMaterial attach="material-3" color={color} />
                <meshStandardMaterial attach="material-4" color={color} />
                {cover ? (
                    <meshStandardMaterial attach="material-5" map={texture} />
                ) : (
                    <meshStandardMaterial attach="material-5" color={color} />
                )}
            </mesh>

            {/* Pages block */}
            <mesh position={[0.01, 0, 0]} scale={[0.98, 0.98, 0.9]}>
                <boxGeometry args={[1.7, 2.4, 0.05]} />
                <meshStandardMaterial color="#f0f0f0" />
            </mesh>

            {/* Title Text (Optional, could be a texture) */}
        </group>
    );
}
