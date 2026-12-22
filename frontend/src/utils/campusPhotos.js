export const CAMPUS_PHOTO_SLOTS = [
  { key: 'exterior', label: 'School Exterior', category: 'EXTERIOR', defaultUrl: '/images/campus-exterior.jpg' },
  { key: 'entrance', label: 'School Entrance', category: 'ENTRANCE', defaultUrl: '/images/school-entrance.jpg' },
  { key: 'reception', label: 'Reception Area', category: 'RECEPTION', defaultUrl: '/images/reception-hall.jpg' },
  { key: 'classroom', label: 'Smart Classrooms', category: 'CLASSROOMS', defaultUrl: '/images/smart-classroom.jpg' },
  { key: 'computerLab', label: 'Computer Lab', category: 'COMPUTER_LAB', defaultUrl: '/images/computer-lab.jpg' },
  { key: 'scienceLab', label: 'Science Laboratory', category: 'SCIENCE_LAB', defaultUrl: '/images/science-lab.jpg' },
  { key: 'library', label: 'Library', category: 'LIBRARY', defaultUrl: '/images/library-commons.jpg' },
  { key: 'principalOffice', label: 'Principal Office', category: 'ADMINISTRATION', defaultUrl: '/images/principal-office.jpg' },
  { key: 'playground', label: 'Playground', category: 'SPORTS', defaultUrl: '/images/playground-arena.jpg' },
  { key: 'auditorium', label: 'Auditorium', category: 'AUDITORIUM', defaultUrl: '/images/auditorium-hall.jpg' },
  { key: 'otherFacility', label: 'Other Facilities', category: 'FACILITIES', defaultUrl: '/images/campus-exterior.jpg' },
];

const STORAGE_KEY = 'aia_custom_campus_photos_v1';

export function getCampusPhotos() {
  const defaults = {};
  CAMPUS_PHOTO_SLOTS.forEach((s) => {
    defaults[s.key] = s.defaultUrl;
  });
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const saved = JSON.parse(raw);
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

export function saveCampusPhoto(key, dataUrl) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const current = raw ? JSON.parse(raw) : {};
    current[key] = dataUrl;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent('campus-photos-updated'));
    return true;
  } catch {
    return false;
  }
}

export function resetCampusPhoto(key) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const current = raw ? JSON.parse(raw) : {};
    delete current[key];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent('campus-photos-updated'));
  } catch {
    // Ignore storage errors
  }
}

export function resetAllCampusPhotos() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('campus-photos-updated'));
  } catch {
    // Ignore storage errors
  }
}

export function compressImageFile(file, maxDimension = 1280, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
