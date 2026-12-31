export function shareXConfig(origin: string, key: string) {
  return {
    Version: "15.0.0",
    Name: "Lemon",
    DestinationType: "ImageUploader, FileUploader",
    RequestMethod: "POST",
    RequestURL: `${origin}/api/upload?format=text`,
    Body: "MultipartFormData",
    FileFormName: "file",
    Headers: { "X-Upload-Key": key },
    ResponseType: "Text",
    URL: "{response}",
  }
}

export type ShareXConfig = ReturnType<typeof shareXConfig>
