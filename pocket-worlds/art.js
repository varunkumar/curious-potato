// The pictures of a scene. A picture that fails to load leaves its plain color.
export const artOf = (scene) => (name) => new Promise((resolve) => {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth || 512;
    canvas.height = image.naturalHeight || 512;
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    resolve(canvas);
  };
  image.onerror = () => resolve(null);
  image.src = `/pocket-worlds/${scene}/${name}.svg`;
});
