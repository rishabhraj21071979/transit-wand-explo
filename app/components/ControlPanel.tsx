import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';


interface ControlPanelProps {
  onMarkStop: () => void;
  onNextStop: () => void;
  onEndTrip: () => void;
  isMarkingStop: boolean;
  currentStopNumber: number;
}

export default function ControlPanel({
  onMarkStop,
  onNextStop,
  onEndTrip,
  isMarkingStop,
  currentStopNumber
}: ControlPanelProps) {
  return (
    <View style={styles.container}>
      {!isMarkingStop ? (
        // Not at a stop - show "Mark Stop" button
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={onMarkStop}
        >
          
          <Text style={styles.buttonText}>MARK STOP</Text>
        </TouchableOpacity>
      ) : (
        // At a stop - show "Next Stop" button
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={onNextStop}
        >
          
          <Text style={styles.buttonText}>
            STOP {currentStopNumber} ✓ → NEXT
          </Text>
        </TouchableOpacity>
      )}

      {/* End Trip Button (always visible) */}
      <TouchableOpacity 
        style={styles.dangerButton}
        onPress={onEndTrip}
      >
        
        <Text style={styles.buttonText}>END TRIP</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  primaryButton: {
    flex: 2,
    flexDirection: 'row',
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButton: {
    flex: 2,
    flexDirection: 'row',
    backgroundColor: '#10B981',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});