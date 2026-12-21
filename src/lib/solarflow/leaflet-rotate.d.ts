import "leaflet";
declare module "leaflet" {
  interface MapOptions {
    rotate?: boolean;
    bearing?: number;
    rotateControl?: boolean;
    touchRotate?: boolean;
    shiftKeyRotate?: boolean;
  }
  interface Map {
    setBearing(bearing: number): this;
    getBearing(): number;
  }
}
