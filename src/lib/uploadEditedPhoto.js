import { base44 } from '@/api/base44Client';

export async function editedImageToFile(editedImage) {
  if (!editedImage?.imageBase64) throw new Error('edited_image_missing');

  const response = await fetch(editedImage.imageBase64);
  if (!response.ok) throw new Error('edited_image_unavailable');
  const blob = await response.blob();
  return new File(
    [blob],
    editedImage.fullName || `${editedImage.name || 'photo'}.${editedImage.extension || 'jpg'}`,
    { type: editedImage.mimeType || blob.type || 'image/jpeg' },
  );
}

export async function uploadEditedPhoto(editedImage) {
  const file = await editedImageToFile(editedImage);
  const { data } = await base44.functions.invoke('adminUpload', {
    file,
    visibility: 'public',
  });
  if (!data?.file_url) throw new Error('upload_failed');
  return data.file_url;
}
