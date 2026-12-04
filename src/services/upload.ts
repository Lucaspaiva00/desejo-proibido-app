import { File } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";
export async function uploadFotoCloudinary(
    uri: string
) {

    const formData = new FormData();

    formData.append(
        "upload_preset",
        "desejoproibido"
    );

    formData.append(
        "folder",
        "desejoproibido"
    );

    if (Platform.OS === "web") {
        const blob = await fetch(uri).then((response) => response.blob());
        formData.append("file", blob, "foto.jpg");
    } else {
        formData.append("file", new File(uri));
    }

    const response = await (Platform.OS === "web" ? fetch : expoFetch)(
        "https://api.cloudinary.com/v1_1/dfdinbti3/image/upload",
        {
            method: "POST",
            body: formData,
        }
    );

    const data = await response.json();

    if (!response.ok || !data.secure_url) {
        throw new Error(data?.error?.message || "Falha ao carregar a foto.");
    }
    return data;
}
export async function uploadAudioCloudinary(uri: string) {
    const formData = new FormData();
    if (Platform.OS === "web") {
        const blob = await fetch(uri).then((response) => response.blob());
        const extensao = blob.type.includes("mp4") ? "mp4" : "webm";
        formData.append("file", blob, `audio.${extensao}`);
    } else {
        formData.append("file", new File(uri));
    }
    formData.append("upload_preset", "desejoproibido");
    formData.append("folder", "desejoproibido/chat/audios");

    const response = await (Platform.OS === "web" ? fetch : expoFetch)("https://api.cloudinary.com/v1_1/dfdinbti3/video/upload", {
        method: "POST",
        body: formData,
    });
    const data = await response.json();
    if (!response.ok || !data.public_id || !data.format) {
        throw new Error(data?.error?.message || "Falha ao carregar o áudio.");
    }
    return `${data.public_id}.${data.format}`;
}
