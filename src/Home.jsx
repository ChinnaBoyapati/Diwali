import React, { useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { Button, TextField } from "@mui/material";

const Home = () => {
    const mountRef = useRef(null);
    const [imageSrc, setImageSrc] = useState(null);
    const [name, setName] = useState("");
    const [bgAudio, setBgAudio] = useState(null);
    const [videoURL, setVideoURL] = useState(null);

    const handleImageUpload = (event) => {
        const file = event.target.files[0];
        if (file) {
            setImageSrc(URL.createObjectURL(file));
            if (!bgAudio) {
                const audio = new Audio("/sounds/happy_diwali-1.mp3");
                audio.loop = true;
                audio.volume = 0.3;
                audio.play().catch(() => console.log("User interaction needed"));
                setBgAudio(audio);
            }
        }
    };

    const downloadVideo = () => {
        if (videoURL) {
            const a = document.createElement("a");
            a.href = videoURL;
            a.download = "diwali_video.webm";
            a.click();
        }
    };

    useEffect(() => {
        if (!imageSrc) return;

        let scene, camera, renderer, imageParticles;
        let fireworks = [], sparks = [], rockets = [];
        const clock = new THREE.Clock();
        const width = window.innerWidth;
        const height = window.innerHeight;

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 2000);
        camera.position.z = 500;

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        renderer.setClearColor(0x000000, 1);
        mountRef.current.innerHTML = "";
        mountRef.current.appendChild(renderer.domElement);

        // --- Text canvas ---
        const textCanvas = document.createElement("canvas");
        textCanvas.width = 512;
        textCanvas.height = 128;
        const textCtx = textCanvas.getContext("2d");
        const canvasTexture = new THREE.CanvasTexture(textCanvas);
        const textMaterial = new THREE.SpriteMaterial({ map: canvasTexture });
        const textSprite = new THREE.Sprite(textMaterial);
        textSprite.position.set(0, 200, 0);
        textSprite.scale.set(400, 100, 1);
        scene.add(textSprite);

        let textOffsetX = -200;
        let glowPhase = 0;

        const updateText = () => {
            textCtx.clearRect(0, 0, 512, 128);

            // Slide animation
            if (textOffsetX < 0) textOffsetX += 4;

            // Glow animation
            const glowColors = ["#FFD700", "#FFFF00", "#FFA500", "#FF4500"];
            glowPhase += 0.05;
            const color = glowColors[Math.floor(glowPhase) % 4];
            textCtx.fillStyle = color;

            textCtx.font = "bold 48px Arial";
            textCtx.textAlign = "center";
            textCtx.fillText("Happy Diwali", 256 + textOffsetX, 50);
            if (name) textCtx.fillText(name, 256 + textOffsetX, 100);

            canvasTexture.needsUpdate = true;
        };

        // Firework sound
        const fireworkSound = new Audio("/sounds/firework.mp3");
        fireworkSound.volume = 0.7;

        const img = new Image();
        img.src = imageSrc;

        img.onload = () => {
            const imgWidth = 380;
            const imgHeight = 380;
            const ctx = document.createElement("canvas").getContext("2d");
            ctx.canvas.width = imgWidth;
            ctx.canvas.height = imgHeight;
            ctx.drawImage(img, 0, 0, imgWidth, imgHeight);
            const imageData = ctx.getImageData(0, 0, imgWidth, imgHeight).data;

            const geometry = new THREE.BufferGeometry();
            const positions = [];
            const colors = [];
            const targetPositions = [];

            for (let y = 0; y < imgHeight; y += 3) {
                for (let x = 0; x < imgWidth; x += 3) {
                    const i = (y * imgWidth + x) * 4;
                    const r = imageData[i], g = imageData[i + 1], b = imageData[i + 2], a = imageData[i + 3];
                    if (a > 128) {
                        const tx = x - imgWidth / 2;
                        const ty = imgHeight / 2 - y;
                        const tz = 50;
                        targetPositions.push(tx, ty, tz);

                        const corner = Math.floor(Math.random() * 4);
                        let startX, startY;
                        switch (corner) {
                            case 0: startX = -width / 2 - 200 * Math.random(); startY = height / 2 + 200 * Math.random(); break;
                            case 1: startX = width / 2 + 200 * Math.random(); startY = height / 2 + 200 * Math.random(); break;
                            case 2: startX = -width / 2 - 200 * Math.random(); startY = -height / 2 - 200 * Math.random(); break;
                            case 3: startX = width / 2 + 200 * Math.random(); startY = -height / 2 - 200 * Math.random(); break;
                            default: startX = 0; startY = -500;
                        }
                        const startZ = (Math.random() - 0.5) * 800 + 50;
                        positions.push(startX, startY, startZ);
                        colors.push(r / 255, g / 255, b / 255);
                    }
                }
            }

            geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
            imageParticles = new THREE.Points(
                geometry,
                new THREE.PointsMaterial({ size: 2, vertexColors: true, transparent: true, opacity: 1 })
            );
            scene.add(imageParticles);

            // --- Fireworks/Sparks/Rockets ---
            const createFirework = (x, y, z) => {
                const fireGeo = new THREE.BufferGeometry();
                const count = 100 + Math.floor(Math.random() * 100);
                const positions = [], colors = [];
                const color = new THREE.Color(Math.random(), Math.random(), Math.random());
                for (let i = 0; i < count; i++) {
                    positions.push(0, 0, 0);
                    colors.push(color.r, color.g, color.b);
                }
                fireGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
                fireGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
                const fireMat = new THREE.PointsMaterial({ size: 3, vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending });
                const firePoints = new THREE.Points(fireGeo, fireMat);
                firePoints.position.set(x, y, z - 100);
                firePoints.userData = {
                    velocity: Array.from({ length: count }, () => {
                        const angle = Math.random() * 2 * Math.PI;
                        const phi = Math.random() * Math.PI;
                        const speed = 2 + Math.random() * 4;
                        return { x: Math.sin(phi) * Math.cos(angle) * speed, y: Math.sin(phi) * Math.sin(angle) * speed, z: Math.cos(phi) * speed };
                    }),
                    age: 0,
                    lifespan: 100
                };
                fireworks.push(firePoints);
                scene.add(firePoints);
                const sound = fireworkSound.cloneNode();
                sound.play().catch(() => { });
            };

            const createSparks = () => {
                const sparkGeo = new THREE.BufferGeometry();
                const count = 50 + Math.floor(Math.random() * 50);
                const positions = [], colors = [];
                for (let i = 0; i < count; i++) {
                    positions.push((Math.random() - 0.5) * width, -height / 2, (Math.random() - 0.5) * 400 - 120);
                    colors.push(1, 1, 0.5);
                }
                sparkGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
                sparkGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
                const sparkMat = new THREE.PointsMaterial({ size: 2, vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending });
                const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
                sparkPoints.userData = { velocity: Array.from({ length: count }, () => ({ x: 0, y: 2 + Math.random() * 2, z: 0 })) };
                sparks.push(sparkPoints);
                scene.add(sparkPoints);
            };

            const createRocket = () => {
                const rocketGeo = new THREE.BufferGeometry();
                rocketGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
                const rocketMat = new THREE.PointsMaterial({ size: 4, color: 0xffaa00 });
                const rocketPoints = new THREE.Points(rocketGeo, rocketMat);
                const startX = (Math.random() - 0.5) * width;
                const startZ = (Math.random() - 0.5) * 400 - 150;
                rocketPoints.position.set(startX, -height / 2, startZ);
                const trailGeo = new THREE.BufferGeometry();
                const trailPositions = [];
                const trailCount = 25;
                for (let i = 0; i < trailCount; i++) trailPositions.push(0, -i * 2, 0);
                trailGeo.setAttribute("position", new THREE.Float32BufferAttribute(trailPositions, 3));
                const trailMat = new THREE.PointsMaterial({ size: 2, color: 0xffaa00, transparent: true, opacity: 0.7 });
                const trailPoints = new THREE.Points(trailGeo, trailMat);
                rocketPoints.userData = { velocityY: 3 + Math.random() * 3, targetY: Math.random() * (height / 2), trailPoints };
                rockets.push(rocketPoints);
                scene.add(rocketPoints); scene.add(trailPoints);
            };

            const animate = () => {
                requestAnimationFrame(animate);

                const pos = geometry.attributes.position.array;
                for (let i = 0; i < targetPositions.length; i += 3) {
                    pos[i] += (targetPositions[i] - pos[i]) * 0.05;
                    pos[i + 1] += (targetPositions[i + 1] - pos[i + 1]) * 0.05;
                    pos[i + 2] += (targetPositions[i + 2] - pos[i + 2]) * 0.05;
                }
                geometry.attributes.position.needsUpdate = true;
                imageParticles.rotation.y = clock.getElapsedTime() * 0.1;

                if (Math.random() < 0.02) createRocket();
                if (Math.random() < 0.02) createSparks();

                rockets.forEach((r, idx) => {
                    r.position.y += r.userData.velocityY;
                    const trail = r.userData.trailPoints;
                    const trailPos = trail.geometry.attributes.position.array;
                    for (let i = trailPos.length - 3; i >= 3; i -= 3) {
                        trailPos[i] = trailPos[i - 3]; trailPos[i + 1] = trailPos[i - 2]; trailPos[i + 2] = trailPos[i - 1];
                    }
                    trailPos[0] = r.position.x; trailPos[1] = r.position.y; trailPos[2] = r.position.z;
                    trail.geometry.attributes.position.needsUpdate = true;
                    if (r.position.y >= r.userData.targetY) {
                        createFirework(r.position.x, r.position.y, r.position.z);
                        scene.remove(r); scene.remove(trail); rockets.splice(idx, 1);
                    }
                });

                fireworks.forEach((fw, idx) => {
                    const positions = fw.geometry.attributes.position.array;
                    fw.userData.age++;
                    for (let i = 0; i < positions.length; i += 3) {
                        positions[i] += fw.userData.velocity[i / 3].x;
                        positions[i + 1] += fw.userData.velocity[i / 3].y;
                        positions[i + 2] += fw.userData.velocity[i / 3].z;
                    }
                    fw.geometry.attributes.position.needsUpdate = true;
                    fw.material.opacity -= 0.01;
                    if (fw.userData.age > fw.userData.lifespan) { scene.remove(fw); fireworks.splice(idx, 1); }
                });

                sparks.forEach((sp, idx) => {
                    const positions = sp.geometry.attributes.position.array;
                    for (let i = 0; i < positions.length; i += 3) {
                        positions[i + 1] += sp.userData.velocity[i / 3].y;
                        if (positions[i + 1] > height / 2) positions[i + 1] = -height / 2;
                    }
                    sp.geometry.attributes.position.needsUpdate = true;
                    sp.material.opacity -= 0.002;
                    if (sp.material.opacity <= 0) { scene.remove(sp); sparks.splice(idx, 1); }
                });

                updateText();
                renderer.render(scene, camera);
            };

            animate();

            // --- Recording ---
            const canvasStream = renderer.domElement.captureStream(30);
            const audioContext = new AudioContext();
            const track = audioContext.createMediaElementSource(bgAudio);
            const dest = audioContext.createMediaStreamDestination();
            track.connect(dest); track.connect(audioContext.destination);
            const combinedStream = new MediaStream([...canvasStream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
            const mediaRecorder = new MediaRecorder(combinedStream);
            const chunks = [];
            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: "video/webm" });
                setVideoURL(URL.createObjectURL(blob));
            };
            mediaRecorder.start();
            setTimeout(() => mediaRecorder.stop(), 10000);
        };

        const handleResize = () => {
            const w = window.innerWidth, h = window.innerHeight;
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };
        window.addEventListener("resize", handleResize);
        return () => {
            window.removeEventListener("resize", handleResize);
            mountRef.current.innerHTML = "";
        };
    }, [imageSrc, name, bgAudio]);

    return (
        <div style={{ width: "100%", height: "100vh", background: "#000", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: "20px", left: "20px", zIndex: 10, display: "flex", flexDirection: "column", gap: "10px" }}>
                <TextField
                    variant="outlined"
                    placeholder="Enter your name"
                    size="small"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    sx={{ background: "#fff", borderRadius: "4px" }}
                />
                <input type="file" accept="image/*" id="upload-image" style={{ display: "none" }} onChange={handleImageUpload} />
                <label htmlFor="upload-image">
                    <Button variant="contained" color="primary" component="span">Upload Image</Button>
                </label>
            </div>

            {imageSrc && videoURL && (
                <div
                    style={{
                        position: "absolute",
                        top: "calc(100% - 80px)", // position just below the visible canvas
                        left: "50%",
                        transform: "translateX(-50%)",
                        zIndex: 10,
                        width: "90%",
                        textAlign: "center",
                    }}
                >
                    <Button
                        variant="contained"
                        color="secondary"
                        onClick={downloadVideo}
                        sx={{ width: "100%", maxWidth: "300px" }}
                    >
                        Download Video
                    </Button>
                </div>
            )}




            <div ref={mountRef} style={{ width: "100%", height: "100%", position: "absolute", top: 0, left: 0 }} />
        </div>
    );
};

export default Home;

