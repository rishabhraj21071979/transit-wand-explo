export interface Stop {
  id: string;
  sequence: number;
  name?: string;
  location: {
    latitude: number;
    longitude: number;
  };
  arrivalTime: Date;
  departureTime?: Date;
  passengers: {
    boarding: number;
    alighting: number;
  };
}

export interface Trip {
  id: string;
  startTime: Date;
  endTime?: Date;
  route: Array<{
    latitude: number;
    longitude: number;
    timestamp: Date;
  }>;
  stops: Stop[];
  totalPassengers: number;
  surveyorId?: string;
}