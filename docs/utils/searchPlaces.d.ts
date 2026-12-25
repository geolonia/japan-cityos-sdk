export type SearchResult = {
    id: string;
    name: string;
    address: string;
    lng: number;
    lat: number;
    source: "nominatim";
};
export declare function searchPlaces(query: string, options?: {
    limit?: number;
    signal?: AbortSignal;
}): Promise<SearchResult[]>;
