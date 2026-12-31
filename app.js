
let photos = [];
let current = 0;

const grid = document.querySelector('#gallery-grid');
const count = document.querySelector('#photo-count');
const empty = document.querySelector('#empty-state');
const dialog = document.querySelector('#viewer');
const viewerImage = document.querySelector('#viewer-image');
const viewerCaption = document.querySelector('#viewer-caption');
const closeButton = document.querySelector('.close');

// Download button automatically created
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

function resetZoom() {
  scale = 1;
  translateX = 0;
  translateY = 0;
  pointers.clear();
  initialPinchDistance = 0;
  viewerImage.style.transform = 'translate(0px, 0px) scale(1)';
}

function updateZoom() {
  viewerImage.style.transform =
    `translate(${translateX}px, ${translateY}px) scale(${scale})`;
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
  viewerImage.alt = photo.title || 'Photograph by Arun K Divakaran';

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

// Close when clicking outside the photo
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    dialog.close();
    resetZoom();
  }
});

// Calculate distance between two fingers
function getDistance(p1, p2) {
  return Math.hypot(
    p1.x - p2.x,
    p1.y - p2.y
  );
}

// Touch and mouse zoom / pan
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
  }
});

viewerImage.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId)) return;

  pointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY
  });

  if (pointers.size === 2) {
    const points = [...pointers.values()];
    const distance = getDistance(points[0], points[1]);

    if (initialPinchDistance > 0) {
      scale = Math.min(
        5,
        Math.max(
          1,
          initialPinchScale * distance / initialPinchDistance
        )
      );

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
  pointers.delete(event.pointerId);

  if (pointers.size < 2) {
    initialPinchDistance = 0;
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

  scale = Math.min(
    5,
    Math.max(
      1,
      scale + (event.deltaY < 0 ? 0.2 : -0.2)
    )
  );

  if (scale === 1) {
    translateX = 0;
    translateY = 0;
  }

  updateZoom();

}, { passive: false });

// Double click to zoom on laptop
viewerImage.addEventListener('dblclick', () => {
  if (scale > 1) {
    resetZoom();
  } else {
    scale = 2;
    updateZoom();
  }
});

document.querySelector('#year').textContent =
  new Date().getFullYear();

loadGallery();
