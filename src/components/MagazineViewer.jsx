import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, PerspectiveCamera, Float, useCursor, useTexture } from '@react-three/drei';
import { booksData } from '../data';
import { easing } from 'maath';
import * as THREE from 'three';

const easingFactor = 0.5;
const easingFactorFold = 0.3;
const insideCurveStrength = 0.18;
const outsideCurveStrength = 0.05;
const turningCurveStrength = 0.09;

const PAGE_WIDTH = 1.28;
const PAGE_HEIGHT = 1.71;
const PAGE_DEPTH = 0.003;
const PAGE_SEGMENTS = 30;
const SEGMENT_WIDTH = PAGE_WIDTH / PAGE_SEGMENTS;

// Create page geometry with skinning
const pageGeometry = new THREE.BoxGeometry(
    PAGE_WIDTH,
    PAGE_HEIGHT,
    PAGE_DEPTH,
    PAGE_SEGMENTS,
    1
);

pageGeometry.translate(PAGE_WIDTH / 2, 0, 0);

const position = pageGeometry.attributes.position;
const vertex = new THREE.Vector3();
const skinIndexes = [];
const skinWeights = [];

for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    const x = vertex.x;

    const skinIndex = Math.max(0, Math.floor(x / SEGMENT_WIDTH));
    let skinWeight = (x % SEGMENT_WIDTH) / SEGMENT_WIDTH;

    skinIndexes.push(skinIndex, skinIndex + 1, 0, 0);
    skinWeights.push(1 - skinWeight, skinWeight, 0, 0);
}

pageGeometry.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(skinIndexes, 4)
);
pageGeometry.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(skinWeights, 4)
);

const whiteColor = new THREE.Color("white");
const emissiveColor = new THREE.Color("orange");

const pageMaterials = [
    new THREE.MeshStandardMaterial({ color: whiteColor, roughness: 0.9, metalness: 0 }),
    new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.9, metalness: 0 }),
    new THREE.MeshStandardMaterial({ color: whiteColor, roughness: 0.9, metalness: 0 }),
    new THREE.MeshStandardMaterial({ color: whiteColor, roughness: 0.9, metalness: 0 }),
];

// Page component with bone-based animation
function Page({ number, opened, bookClosed, totalPages, frontImage, backImage, ...props }) {
    const group = useRef();
    const turnedAt = useRef(0);
    const lastOpened = useRef(opened);
    const skinnedMeshRef = useRef();
    const [highlighted, setHighlighted] = useState(false);

    const frontTexture = useTexture(frontImage || "/cover.png");
    const backTexture = useTexture(backImage || "/cover.png");

    // Fix texture orientation for back page if needed. 
    // Usually back face of a plane is mirrored, but since we are using a box geometry and different materials,
    // we might need to adjust texture coordinates or rotation.
    // However, standard mapping on a box face should be upright.
    // Let's assume standard mapping first.

    useCursor(highlighted);

    const manualSkinnedMesh = useMemo(() => {
        const bones = [];
        for (let i = 0; i <= PAGE_SEGMENTS; i++) {
            let bone = new THREE.Bone();
            bones.push(bone);
            if (i === 0) {
                bone.position.x = 0;
            } else {
                bone.position.x = SEGMENT_WIDTH;
            }
            if (i > 0) {
                bones[i - 1].add(bone);
            }
        }
        const skeleton = new THREE.Skeleton(bones);

        // Custom materials for this page
        const mat4 = new THREE.MeshStandardMaterial({
            color: whiteColor,
            roughness: 0.9,
            metalness: 0,
            emissive: emissiveColor,
            emissiveIntensity: 0,
            map: frontTexture,
        });

        const mat5 = new THREE.MeshStandardMaterial({
            color: whiteColor,
            roughness: 0.9,
            metalness: 0,
            emissive: emissiveColor,
            emissiveIntensity: 0,
            map: backTexture,
        });

        const materials = [
            ...pageMaterials,
            mat4,
            mat5,
        ];

        const mesh = new THREE.SkinnedMesh(pageGeometry, materials);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.add(skeleton.bones[0]);
        mesh.bind(skeleton);
        return mesh;
    }, [number, frontTexture, backTexture]);

    useFrame((_, delta) => {
        if (!skinnedMeshRef.current) return;

        const emissiveIntensity = highlighted ? 0.22 : 0;
        skinnedMeshRef.current.material[4].emissiveIntensity =
            skinnedMeshRef.current.material[5].emissiveIntensity = THREE.MathUtils.lerp(
                skinnedMeshRef.current.material[4].emissiveIntensity,
                emissiveIntensity,
                0.1
            );

        if (lastOpened.current !== opened) {
            turnedAt.current = +new Date();
            lastOpened.current = opened;
        }

        let turningTime = Math.min(400, new Date() - turnedAt.current) / 400;
        turningTime = Math.sin(turningTime * Math.PI);

        let targetRotation = opened ? -Math.PI / 2 : Math.PI / 2;
        if (!bookClosed) {
            targetRotation += THREE.MathUtils.degToRad(number * 0.8);
        }

        const bones = skinnedMeshRef.current.skeleton.bones;
        for (let i = 0; i < bones.length; i++) {
            const target = i === 0 ? group.current : bones[i];

            const insideCurveIntensity = i < 8 ? Math.sin(i * 0.2 + 0.25) : 0;
            const outsideCurveIntensity = i >= 8 ? Math.cos(i * 0.3 + 0.09) : 0;
            const turningIntensity =
                Math.sin(i * Math.PI * (1 / bones.length)) * turningTime;

            let rotationAngle =
                insideCurveStrength * insideCurveIntensity * targetRotation -
                outsideCurveStrength * outsideCurveIntensity * targetRotation +
                turningCurveStrength * turningIntensity * targetRotation;

            let foldRotationAngle = THREE.MathUtils.degToRad(Math.sign(targetRotation) * 2);

            if (bookClosed) {
                if (i === 0) {
                    rotationAngle = targetRotation;
                    foldRotationAngle = 0;
                } else {
                    rotationAngle = 0;
                    foldRotationAngle = 0;
                }
            }

            easing.dampAngle(
                target.rotation,
                "y",
                rotationAngle,
                easingFactor,
                delta
            );

            const foldIntensity =
                i > 8
                    ? Math.sin(i * Math.PI * (1 / bones.length) - 0.5) * turningTime
                    : 0;

            easing.dampAngle(
                target.rotation,
                "x",
                foldRotationAngle * foldIntensity,
                easingFactorFold,
                delta
            );
        }
    });

    return (
        <group
            {...props}
            ref={group}
            onPointerEnter={(e) => {
                e.stopPropagation();
                setHighlighted(true);
            }}
            onPointerLeave={(e) => {
                e.stopPropagation();
                setHighlighted(false);
            }}
        >
            <primitive
                object={manualSkinnedMesh}
                ref={skinnedMeshRef}
                position-z={-number * PAGE_DEPTH}
            />
        </group>
    );
}

// Book component
function Book({ pages = [], targetPage = 0, ...props }) {
    const [currentPage, setCurrentPage] = useState(0);
    const [delayedPage, setDelayedPage] = useState(0);

    useEffect(() => {
        setCurrentPage(targetPage);
    }, [targetPage]);

    useEffect(() => {
        let timeout;
        const goToPage = () => {
            setDelayedPage((delayedPage) => {
                if (currentPage === delayedPage) {
                    return delayedPage;
                } else {
                    timeout = setTimeout(
                        () => {
                            goToPage();
                        },
                        Math.abs(currentPage - delayedPage) > 2 ? 50 : 150
                    );
                    if (currentPage > delayedPage) {
                        return delayedPage + 1;
                    }
                    if (currentPage < delayedPage) {
                        return delayedPage - 1;
                    }
                }
            });
        };
        goToPage();
        return () => {
            clearTimeout(timeout);
        };
    }, [currentPage]);

    const sheetCount = Math.ceil(pages.length / 2);

    return (
        <group rotation-y={-Math.PI / 2} {...props}>
            {Array.from({ length: sheetCount }).map((_, index) => (
                <Page
                    key={index}
                    number={index}
                    opened={delayedPage > index}
                    bookClosed={delayedPage === 0 || delayedPage === sheetCount}
                    totalPages={sheetCount}
                    frontImage={pages[index * 2]}
                    backImage={pages[index * 2 + 1]}
                />
            ))}
        </group>
    );
}

export default function MagazineViewer({ id, onBack }) {
    const book = booksData.find(b => String(b.id) === id);
    // Use the specific uploaded cover for the reader view as requested
    // If book has pages, use them. Otherwise default to the cover repeated or a default set.
    // For now, if pages are missing, we can fallback to just the cover as a single page or a few pages.
    const pages = book?.pages || Array(8).fill("/karo_cover.png");

    const [zoom, setZoom] = useState(1.5);
    const [currentPage, setCurrentPage] = useState(0);
    const totalPages = Math.ceil(pages.length / 2);

    const handleWheel = (e) => {
        const newZoom = zoom - e.deltaY * 0.001;
        setZoom(Math.min(Math.max(newZoom, 0.5), 3)); // Clamp zoom between 0.5 and 3
    };

    const nextPage = () => {
        setCurrentPage(prev => Math.min(prev + 1, totalPages));
    };

    const prevPage = () => {
        setCurrentPage(prev => Math.max(prev - 1, 0));
    };

    return (
        <div
            style={{ width: '100vw', height: '100vh', background: 'linear-gradient(to bottom, #1a1a1a, #2d2d2d)' }}
            onWheel={handleWheel}
        >
            <button
                onClick={onBack}
                style={{
                    position: 'absolute',
                    top: 30,
                    right: 30,
                    zIndex: 100,
                    padding: '12px 24px',
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: 'none',
                    borderRadius: '25px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                    transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                    e.target.style.background = 'rgba(255, 255, 255, 1)';
                    e.target.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                    e.target.style.background = 'rgba(255, 255, 255, 0.95)';
                    e.target.style.transform = 'translateY(0)';
                }}
            >
                ✕ Close
            </button>

            <Canvas shadows camera={{ position: [-0.5, 1, 4], fov: 45 }}>
                <Float
                    rotation-x={-Math.PI / 12}
                    floatIntensity={0.2}
                    speed={1}
                    rotationIntensity={0.5}
                >
                    <Book pages={pages} scale={zoom} targetPage={currentPage} />
                </Float>

                {/* Optimized lighting for readability */}
                <ambientLight intensity={1.5} />
                <directionalLight
                    position={[2, 5, 2]}
                    intensity={0.5}
                    castShadow
                    shadow-mapSize-width={2048}
                    shadow-mapSize-height={2048}
                    shadow-bias={-0.0001}
                />
                <mesh position-y={-1.5} rotation-x={-Math.PI / 2} receiveShadow>
                    <planeGeometry args={[100, 100]} />
                    <shadowMaterial transparent opacity={0.2} />
                </mesh>
            </Canvas>

            {/* Pagination Controls */}
            <div style={{
                position: 'absolute',
                bottom: 50,
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '20px',
                zIndex: 100,
                pointerEvents: 'none' // Allow clicks to pass through container
            }}>
                <button
                    onClick={prevPage}
                    disabled={currentPage === 0}
                    style={{
                        pointerEvents: 'auto',
                        padding: '10px 20px',
                        background: currentPage === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)',
                        color: currentPage === 0 ? 'rgba(255,255,255,0.3)' : 'white',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '20px',
                        cursor: currentPage === 0 ? 'default' : 'pointer',
                        transition: 'all 0.2s'
                    }}
                >
                    Previous
                </button>

                <span style={{ color: 'white', fontSize: '1.2rem', fontWeight: 500 }}>
                    {currentPage} / {totalPages}
                </span>

                <button
                    onClick={nextPage}
                    disabled={currentPage === totalPages}
                    style={{
                        pointerEvents: 'auto',
                        padding: '10px 20px',
                        background: currentPage === totalPages ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.2)',
                        color: currentPage === totalPages ? 'rgba(255,255,255,0.3)' : 'white',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '20px',
                        cursor: currentPage === totalPages ? 'default' : 'pointer',
                        transition: 'all 0.2s'
                    }}
                >
                    Next
                </button>
            </div>

            <div style={{
                position: 'absolute',
                bottom: 20,
                width: '100%',
                textAlign: 'center',
                color: 'rgba(255,255,255,0.4)',
                fontSize: '12px',
                pointerEvents: 'none'
            }}>
                Scroll to Zoom • Use buttons to turn pages
            </div>
        </div>
    );
}
