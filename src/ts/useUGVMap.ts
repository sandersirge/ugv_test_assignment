import type { Ref } from 'vue';
import { ref } from 'vue';
import L from 'leaflet';
import 'leaflet-rotatedmarker';

export interface UGVMap {
    map: L.Map | null;
    marker: (L.Marker & { setRotationAngle: (angle: number) => void }) | null;
    heading: Ref<number>;
    initialize: (container: HTMLDivElement, initialPosition: { lat: number; lng: number }) => void;
    destroy: () => void;
    moveUGV: (forward?: boolean) => void;
    handleKeydown: (event: KeyboardEvent) => void;
    driveTo: (destination: { lat: number; lng: number }) => void;
    addLongPressListener: (
        callback: (e: L.LeafletMouseEvent) => void,
        shouldHandle?: () => boolean
    ) => void;
    removeLongPressListener: () => void;
    setWaypointMarker: (lat: number, lng: number) => void;
    clearWaypointMarker: () => void;
    addSavedWaypointMarker: (id: string, lat: number, lng: number) => void;
    removeSavedWaypointMarker: (id: string) => void;
    clearAllSavedWaypointMarkers: () => void;
}

export function useUGVMap(): UGVMap {
    let map: L.Map | null = null;
    let marker: (L.Marker & { setRotationAngle: (angle: number) => void }) | null = null;
    let waypointMarker: L.Marker | null = null;
    const savedWaypointMarkers = new Map<string, L.Marker>();

    const heading = ref(0);

    let mapElement: HTMLElement | null = null;
    let longPressTimeout: number | null = null;

    function calculateOffsets(lat: number, meters: number, angleRad: number) {
        const latOffset = (meters / 111320) * Math.cos(angleRad);
        const lngOffset = (meters / (40075000 * Math.cos((lat * Math.PI) / 180) / 360)) * Math.sin(angleRad);
        return { latOffset, lngOffset };
    }

    const initialize = (container: HTMLDivElement, initialPosition: { lat: number; lng: number }) => {
        map = L.map(container, { keyboard: false }).setView([initialPosition.lat, initialPosition.lng], 15);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        const arrowIcon = L.icon({
            iconUrl: new URL('../assets/arrow.svg', import.meta.url).href,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        });

        marker = L.marker([initialPosition.lat, initialPosition.lng], {
        rotationAngle: heading.value,
        rotationOrigin: 'center center',
        icon: arrowIcon
        }) as L.Marker & { setRotationAngle: (angle: number) => void };
        marker.addTo(map).bindPopup('UGV Marker').openPopup();
        waypointMarker = null;
    };

    let animationInterval: number | null = null;

    const cancelAnimation = () => {
        if (animationInterval !== null) {
            clearInterval(animationInterval);
            animationInterval = null;
        }
    };

    const animateTo = (targetLat: number, targetLng: number, steps = 50, stepMs = 30) => {
        if (!marker || !map) return;
        cancelAnimation();

        const startPos = marker.getLatLng();
        const stepLat = (targetLat - startPos.lat) / steps;
        const stepLng = (targetLng - startPos.lng) / steps;
        let step = 0;

        animationInterval = window.setInterval(() => {
            step++;
            if (step <= steps) {
                const lat = startPos.lat + stepLat * step;
                const lng = startPos.lng + stepLng * step;
                marker!.setLatLng([lat, lng]);
                map!.setView([lat, lng], map!.getZoom(), { animate: false });
            } else {
                cancelAnimation();
            }
        }, stepMs);
    };

    const destroy = () => {
        cancelAnimation();
        map?.remove();
    };

    const moveUGV = (forward = true) => {
        if (!marker || !map) return;
        const currentPos = marker.getLatLng();

        const meters = forward ? 5 : -5;
        const angleRad = (heading.value * Math.PI) / 180;
        const { latOffset, lngOffset } = calculateOffsets(currentPos.lat, meters, angleRad);
        const newLat = currentPos.lat + latOffset;
        const newLng = currentPos.lng + lngOffset;
        animateTo(newLat, newLng, 8, 20);
    };

    const handleKeydown = (event: KeyboardEvent) => {
        if (!map || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
        switch (event.key) {
            case "ArrowUp":
                moveUGV(true);
                break;
            case "ArrowDown":
                moveUGV(false);
                break;
            case "ArrowLeft":
                heading.value = (heading.value - 3 + 360) % 360;
                marker?.setRotationAngle(heading.value);
                break;
            case "ArrowRight":
                heading.value = (heading.value + 3) % 360;
                marker?.setRotationAngle(heading.value);
                break;
        }
    };

    const driveTo = (destination: { lat: number; lng: number }) => {
        if (marker && map) {
            // Calculate bearing from current position to destination
            const current = marker.getLatLng();
            const dLng = (destination.lng - current.lng) * Math.PI / 180;
            const lat1 = current.lat * Math.PI / 180;
            const lat2 = destination.lat * Math.PI / 180;
            const y = Math.sin(dLng) * Math.cos(lat2);
            const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
            const bearing = ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
            heading.value = bearing;
            marker.setRotationAngle(heading.value);

            animateTo(destination.lat, destination.lng, 60, 25);
        }
    };

    let onMouseDown: (e: MouseEvent) => void;
    let onMouseUp: () => void;
    let onTouchStart: (e: TouchEvent) => void;
    let onTouchEnd: () => void;

    const addLongPressListener = (callback: (e: L.LeafletMouseEvent) => void, shouldHandle: () => boolean = () => true) => {
        if (!map) return;
        mapElement = map.getContainer();

        const triggerLongPress = (clientX: number, clientY: number) => {
            if (!shouldHandle()) return;
            const point = L.point(clientX, clientY);
            const simulatedLatLng = map!.containerPointToLatLng(point);
            const leafletEvent = {
                latlng: simulatedLatLng,
                originalEvent: {} as MouseEvent
            } as L.LeafletMouseEvent;
            callback(leafletEvent);
        };

        onMouseDown = (e: MouseEvent) => {
            if (!shouldHandle() || (e.target as HTMLElement).closest('button, .ui, [data-ignore-longpress]')) return;

            longPressTimeout = window.setTimeout(() => {
                triggerLongPress(e.clientX, e.clientY);
            }, 1500);
        };

        onMouseUp = () => {
            if (longPressTimeout) {
                clearTimeout(longPressTimeout);
                longPressTimeout = null;
            }
        };

        onTouchStart = (e: TouchEvent) => {
            if (!shouldHandle() || (e.target as HTMLElement).closest('button, .ui, [data-ignore-longpress]')) return;

            const touch = e.touches[0];
            longPressTimeout = window.setTimeout(() => {
                triggerLongPress(touch.clientX, touch.clientY);
            }, 1500);
        };

        onTouchEnd = () => {
            if (longPressTimeout) {
                clearTimeout(longPressTimeout);
                longPressTimeout = null;
            }
        };

        mapElement.addEventListener("mousedown", onMouseDown);
        mapElement.addEventListener("mouseup", onMouseUp);
        mapElement.addEventListener("touchstart", onTouchStart);
        mapElement.addEventListener("touchend", onTouchEnd);
    };

    const removeLongPressListener = () => {
        if (!mapElement) return;
        mapElement.removeEventListener("mousedown", onMouseDown);
        mapElement.removeEventListener("mouseup", onMouseUp);
        mapElement.removeEventListener("touchstart", onTouchStart);
        mapElement.removeEventListener("touchend", onTouchEnd);
        mapElement = null;
    };

    return {
        map: map,
        marker: marker,
        heading,
        initialize,
        destroy,
        moveUGV,
        handleKeydown,
        driveTo,
        addLongPressListener,
        removeLongPressListener,
        setWaypointMarker: (lat: number, lng: number) => {
            if (!map) return;
        
            if (!waypointMarker) {
                waypointMarker = L.marker([lat, lng], {
                    icon: L.icon({
                        iconUrl: new URL('../assets/waypoint.svg', import.meta.url).href,
                        iconSize: [25, 41],
                        iconAnchor: [12, 41],
                    }),
                }).addTo(map);
            } else {
                waypointMarker.setLatLng([lat, lng]);
            }
        },
        clearWaypointMarker: () => {
            if (waypointMarker) {
                map?.removeLayer(waypointMarker);
                waypointMarker = null;
            }
        },
        addSavedWaypointMarker: (id: string, lat: number, lng: number) => {
            if (!map) return;
            if (savedWaypointMarkers.has(id)) {
                savedWaypointMarkers.get(id)!.setLatLng([lat, lng]);
                return;
            }
            const m = L.marker([lat, lng], {
                icon: L.icon({
                    iconUrl: new URL('../assets/waypoint.svg', import.meta.url).href,
                    iconSize: [25, 41],
                    iconAnchor: [12, 41],
                }),
            }).addTo(map);
            savedWaypointMarkers.set(id, m);
        },
        removeSavedWaypointMarker: (id: string) => {
            const m = savedWaypointMarkers.get(id);
            if (m) {
                map?.removeLayer(m);
                savedWaypointMarkers.delete(id);
            }
        },
        clearAllSavedWaypointMarkers: () => {
            savedWaypointMarkers.forEach(m => map?.removeLayer(m));
            savedWaypointMarkers.clear();
        },
        
    };
}
