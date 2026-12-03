"use client";

import React, { useState, useRef, useEffect } from "react";

const CARD_ASSET = "/grad-card-inivation.jpeg";

/** Layout ratios tuned for `public/grad-card-inivation.jpeg` (772×1080). */
const LAYOUT = {
    /** Name sits in the gap above the dotted line, under “warmly invite you,”. */
    nameXRatio: 0.5,
    nameYRatio: 0.394,
    nameFontRatio: 0.048,
    /** Stay inside the balloon border. */
    nameMaxWidthRatio: 0.54,
};

/** Playfair matches the invitation serif. Georgia is only a fallback before the font loads. */
const NAME_FONT_FALLBACK = 'Georgia, "Times New Roman", serif';

function playfairFamily() {
    const raw = getComputedStyle(document.body).getPropertyValue("--font-playfair");
    return raw.split(",")[0].replace(/['"]/g, "").trim();
}

function nameFontFamily() {
    const custom = playfairFamily();
    return custom ? `"${custom}", ${NAME_FONT_FALLBACK}` : NAME_FONT_FALLBACK;
}

/** Gold matched to the “Nakasagga Judith” script. Slightly lighter than the ink median so bold type reads the same gold. */
const GUEST_NAME_COLOR = "#B08A55";

function drawCardOverlay(ctx, image, guestName) {
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    const nameMaxW = w * LAYOUT.nameMaxWidthRatio;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0);

    const sanitizedName = guestName.replace(/&/g, "and").trim();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let nameSize = Math.round(w * LAYOUT.nameFontRatio);
    const charCount = sanitizedName.length;
    const wordCount = sanitizedName.split(/\s+/).filter(Boolean).length;

    if (charCount > 16) {
        nameSize = Math.round(nameSize * Math.max(0.55, 1 - (charCount - 16) * 0.02));
    }
    if (wordCount > 3) {
        nameSize = Math.round(nameSize * Math.max(0.7, 1 - (wordCount - 3) * 0.08));
    }

    const setNameFont = (size) => {
        ctx.font = `500 ${size}px ${nameFontFamily()}`;
    };
    setNameFont(nameSize);
    while (nameSize > 11 && ctx.measureText(sanitizedName).width > nameMaxW) {
        nameSize -= 1;
        setNameFont(nameSize);
    }
    ctx.fillStyle = GUEST_NAME_COLOR;
    ctx.fillText(sanitizedName, w * LAYOUT.nameXRatio, h * LAYOUT.nameYRatio);
}

export default function Home() {
    const [guestName, setGuestName] = useState("");
    const [loading, setLoading] = useState(false);
    const canvasRef = useRef(null);
    const baseImageRef = useRef(null);
    const [imageURL, setImageURL] = useState(null);
    const [previewReady, setPreviewReady] = useState(false);

    const cardSrc = CARD_ASSET;

    useEffect(() => {
        setPreviewReady(false);
        const img = new Image();
        img.onload = () => {
            baseImageRef.current = img;
            setPreviewReady(true);
            const canvas = canvasRef.current;
            if (!canvas) return;
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
        };
        img.onerror = () => {
            baseImageRef.current = null;
            setPreviewReady(false);
        };
        img.src = cardSrc;
    }, [cardSrc]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!previewReady) return;
        const img = baseImageRef.current;
        if (!img?.complete) return;

        setLoading(true);
        const sampleSize = Math.round(img.naturalWidth * LAYOUT.nameFontRatio);
        const family = playfairFamily();
        if (family) {
            try {
                await Promise.race([
                    document.fonts.load(`500 ${sampleSize}px "${family}"`),
                    new Promise((resolve) => setTimeout(resolve, 2000)),
                ]);
            } catch {
                // Canvas falls back to Georgia if Playfair cannot load.
            }
        }
        const canvas = canvasRef.current;
        if (!canvas) {
            setLoading(false);
            return;
        }
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        drawCardOverlay(ctx, img, guestName);

        const dataURL = canvas.toDataURL("image/jpeg", 0.92);
        setImageURL(dataURL);
        localStorage.setItem("generatedCard", dataURL);
        setLoading(false);
    };

    const downloadImage = () => {
        const safe = guestName.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_") || "guest";
        const link = document.createElement("a");
        link.href = imageURL;
        link.download = `${safe}.jpeg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const shareImage = () => {
        const savedImageURL = localStorage.getItem("generatedCard");

        if (navigator.share && savedImageURL) {
            fetch(savedImageURL)
                .then((res) => res.blob())
                .then((blob) => {
                    const safe = guestName.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_") || "guest";
                    const file = new File([blob], `${safe}.jpeg`, { type: blob.type });
                    navigator.share({ files: [file] }).catch((err) => console.error("Error sharing:", err));
                });
        } else {
            alert("Sharing is not supported in your browser. Please download the image and share it manually.");
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col items-center py-10">
            <div className="py-10 flex flex-col items-center w-full max-w-5xl px-4">
                <h2 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-semibold text-center text-black">
                    Nakasagga Judith graduation invitation
                </h2>
                <p className="mb-6 sm:mb-8 md:mb-10 text-sm sm:text-base md:text-lg lg:text-xl text-gray-700 text-center">
                    The Ssekandis invite you to celebrate their daughter&apos;s graduation on Saturday, 12th December
                    at Roots Restaurant, Nakasero, at 1:00 PM. Enter the guest name to generate a personal invitation.
                </p>
                <div className="flex flex-wrap justify-center gap-10 w-full">
                    <div className="bg-white shadow-md rounded-lg p-5 w-full md:w-1/2 flex flex-col items-center">
                        <form onSubmit={handleSubmit} className="w-full space-y-4">
                            <div>
                                <label htmlFor="guestName" className="block text-sm font-medium text-gray-700 mb-1">
                                    Name of the person to invite
                                </label>
                                <input
                                    id="guestName"
                                    type="text"
                                    value={guestName}
                                    onChange={(e) => setGuestName(e.target.value)}
                                    placeholder="e.g. Mr. Gonzaga Ssekandi"
                                    required
                                    className="w-full p-3 border border-gray-300 rounded text-black bg-white placeholder-gray-500"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={!previewReady || loading}
                                className="w-full p-3 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Generate card
                            </button>
                        </form>
                        {!previewReady && <p className="mt-3 text-gray-500 text-sm">Loading card artwork…</p>}
                        {loading && <p className="mt-3 text-gray-500">Generating…</p>}
                    </div>
                    {imageURL && (
                        <div className="bg-white shadow-md rounded-lg p-3 w-full md:w-1/2 flex flex-col items-center overflow-hidden">
                            <h2 className="text-lg font-semibold mb-2">Your generated card</h2>
                            <img
                                src={imageURL}
                                alt="Generated card"
                                className="mb-3 max-w-full max-h-[min(70vh,520px)] h-auto object-contain"
                            />
                            <div className="flex justify-between w-full gap-2">
                                <button
                                    type="button"
                                    onClick={downloadImage}
                                    className="flex-1 p-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                                >
                                    Download
                                </button>
                                <button
                                    type="button"
                                    onClick={shareImage}
                                    className="flex-1 p-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm"
                                >
                                    Share
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
    );
}
