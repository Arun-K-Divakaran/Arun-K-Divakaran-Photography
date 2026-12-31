
let photos = [];
let current = 0;

const grid = document.querySelector('#gallery-grid');
const count = document.querySelector('#photo-count');
const empty = document.querySelector('#empty-state');
const dialog = document.querySelector('#viewer');
const viewerImage = document.querySelector('#viewer-image');
const viewerCaption = document.querySelector('#viewer-caption');
const closeButton = document.querySelector('.close');

// Download button
const downloadButton = document.createElement('a');
downloadButton.className = 'download-button';
downloadButton.textContent = '↓ Download Photo';
downloadButton.setAttribute('download', '');
downloadButton.href = '#';
dialog.appendChild(downloadButton);

// Zoom variables
let scale = 1;
let translateX = 0;
let translateY = 0;

let pointers = new Map();

let initialPinchDistance = 0;
let initialPinchScale = 1;
let initialPinchMidpoint = null;
let initialTranslateX = 0;
let initialTranslateY = 0;

let lastX = 0;
let lastY = 0;

async function loadGallery() {
  try {
    const response = await fetch('photos.json', {
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error('Could not load photos.json');
    }

    photos = await response.json();

    if (!Array.isArray(photos)) {
      throw new Error('Gallery data must be a list');
    }

    render();

  } catch (error) {
    count.textContent = 'Gallery unavailable';
    empty.hidden = false;
    empty.textContent =
      'The gallery list could not be loaded. Please check photos.json in the repository.';
  }
}

function render() {
  grid.innerHTML = '';

  count.textContent =
    `${photos.length} photograph${photos.length === 1 ? '' : 's'}`;

  empty.hidden = photos.length !== 0;

  photos.forEach((photo, index) => {
    const button = document.createElement('button');
    button.className = 'photo-card';
    button.type = 'button';

    const img = document.createElement('img');
    img.src = photo.src;
    img.alt = photo.title || 'Photograph by Arun K Divakaran';
    img.loading = 'lazy';

    const label = document.createElement('span');
    label.textContent = photo.title || 'Untitled';

    button.append(img, label);
    button.addEventListener('click', () => openViewer(index));

    grid.append(button);
  });
}

// Keep the photo within the viewer area
function clampPosition() {
  if (scale <= 1) {
    scale = 1;
    translateX = 0;
    translateY = 0;
    return;
  }

  const maxX = Math.max(
    0,
    (viewerImage.offsetWidth * scale - dialog.clientWidth) / 2
  );

  const maxY = Math.max(
    0,
    (viewerImage.offsetHeight * scale - dialog.clientHeight) / 2
  );

  translateX = Math.min(maxX, Math.max(-maxX, translateX));
  translateY = Math.min(maxY, Math.max(-maxY, translateY));
}

function updateZoom() {
  clampPosition();

  viewerImage.style.transform =
    `translate(${translateX}px, ${translateY}px) scale(${scale})`;
}

function resetZoom() {
  scale = 1;
  translateX = 0;
  translateY = 0;

  pointers.clear();
  initialPinchDistance = 0;
  initialPinchMidpoint = null;

  viewerImage.style.transform =
    'translate(0px, 0px) scale(1)';
}

function openViewer(index) {
  current = index;
  showCurrent();
  dialog.showModal();
}

function showCurrent() {
  const photo = photos[current];

  resetZoom();

  viewerImage.src = photo.src;
  viewerImage.alt =
    photo.title || 'Photograph by Arun K Divakaran';

  viewerCaption.textContent = photo.title || '';

  const filename = photo.src.split('/').pop().split('?')[0];

  downloadButton.href = photo.src;
  downloadButton.setAttribute(
    'download',
    filename || 'photograph.jpg'
  );
}

// Close viewer
closeButton.addEventListener('click', () => {
  dialog.close();
  resetZoom();
});

dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    dialog.close();
    resetZoom();
  }
});

function getDistance(p1, p2) {
  return Math.hypot(
    p1.x - p2.x,
    p1.y - p2.y
  );
}

function getMidpoint(p1, p2) {
  return {
    x: (p1.x + p2.x) / 2,
    y: (p1.y + p2.y) / 2
  };
}

// Start touch or mouse interaction
viewerImage.addEventListener('pointerdown', event => {
  event.preventDefault();

  viewerImage.setPointerCapture(event.pointerId);

  pointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  });

  if (pointers.size === 1) {
    lastX = event.clientX;
    lastY = event.clientY;
  }

  if (pointers.size === 2) {
    const points = [...pointers.values()];

    initialPinchDistance = getDistance(points[0], points[1]);
    initialPinchScale = scale;

    initialPinchMidpoint = getMidpoint(points[0], points[1]);

    initialTranslateX = translateX;
    initialTranslateY = translateY;
  }
});

// Move fingers / mouse
viewerImage.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId)) return;

  pointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  });

  if (pointers.size === 2) {
    const points = [...pointers.values()];

    const distance = getDistance(points[0], points[1]);
    const midpoint = getMidpoint(points[0], points[1]);

    if (initialPinchDistance > 0) {
      const newScale = Math.min(
        5,
        Math.max(
          1,
          initialPinchScale * distance / initialPinchDistance
        )
      );

      // Calculate the untransformed image center
      const rect = viewerImage.getBoundingClientRect();

      const centerX = rect.left + rect.width / 2 - translateX;
      const centerY = rect.top + rect.height / 2 - translateY;

      const ratio = newScale / initialPinchScale;

      // Keep the same image point under the moving finger midpoint
      translateX =
        midpoint.x - centerX -
        ratio * (
          initialPinchMidpoint.x - centerX - initialTranslateX
        );

      translateY =
        midpoint.y - centerY -
        ratio * (
          initialPinchMidpoint.y - centerY - initialTranslateY
        );

      scale = newScale;

      updateZoom();
    }

  } else if (pointers.size === 1 && scale > 1) {
    translateX += event.clientX - lastX;
    translateY += event.clientY - lastY;

    updateZoom();
  }

  lastX = event.clientX;
  lastY = event.clientY;
});

function removePointer(event) {
  if (!pointers.has(event.pointerId)) return;

  pointers.delete(event.pointerId);

  if (pointers.size < 2) {
    initialPinchDistance = 0;
    initialPinchMidpoint = null;
  }

  if (pointers.size === 1) {
    const remaining = [...pointers.values()][0];

    lastX = remaining.x;
    lastY = remaining.y;
  }
}

viewerImage.addEventListener('pointerup', removePointer);
viewerImage.addEventListener('pointercancel', removePointer);
viewerImage.addEventListener('lostpointercapture', removePointer);

// Laptop mouse wheel zoom
viewerImage.addEventListener('wheel', event => {
  event.preventDefault();

  const oldScale = scale;

  const newScale = Math.min(
    5,
    Math.max(
      1,
      scale + (event.deltaY < 0 ? 0.2 : -0.2)
    )
  );

  if (newScale === 1) {
    resetZoom();
    return;
  }

  const rect = viewerImage.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2 - translateX;
  const centerY = rect.top + rect.height / 2 - translateY;

  const ratio = newScale / oldScale;

  translateX =
    event.clientX - centerX -
    ratio * (event.clientX - centerX - translateX);

  translateY =
    event.clientY - centerY -
    ratio * (event.clientY - centerY - translateY);

  scale = newScale;

  updateZoom();

}, { passive: false });

// Double click zoom
viewerImage.addEventListener('dblclick', () => {
  if (scale > 1) {
    resetZoom();
  } else {
    scale = 2;
    translateX = 0;
    translateY = 0;
    updateZoom();
  }
});

document.querySelector('#year').textContent =
  new Date().getFullYear();

loadGallery();
