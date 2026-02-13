import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface PassengerCounterProps {
  boarding: number;
  alighting: number;
  onBoardingPress: () => void;
  onAlightingPress: () => void;
  onBoardingReset?: () => void;
  onAlightingReset?: () => void;
}

export default function PassengerCounter({
  boarding,
  alighting,
  onBoardingPress,
  onAlightingPress,
  onBoardingReset,
  onAlightingReset
}: PassengerCounterProps) {
  return (
    <View style={styles.container}>
      {/* Boarding Counter */}
      <View style={styles.counterSection}>
        <Text style={styles.label}>BOARDING</Text>
        <View style={styles.counterRow}>
          <TouchableOpacity 
            style={[styles.button]}
            onPress={onBoardingReset}
          >
            <Text>A</Text>
          </TouchableOpacity>
          
          <Text style={styles.count}>{boarding}</Text>
          
          <TouchableOpacity 
            style={[styles.button]}
            onPress={onBoardingPress}
          >
             <Text>B</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Alighting Counter */}
      <View style={styles.counterSection}>
        <Text style={styles.label}>ALIGHTING</Text>
        <View style={styles.counterRow}>
          <TouchableOpacity 
            style={[styles.button]}
            onPress={onAlightingReset}
          >
            <Text>C</Text>
          </TouchableOpacity>
          
          <Text style={styles.count}>{alighting}</Text>
          
          <TouchableOpacity 
            style={[styles.button]}
            onPress={onAlightingPress}
          >
             <Text>D</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
  },
  counterSection: {
    alignItems: 'center',
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 10,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  button: {
    padding: 8,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
  },
  count: {
    fontSize: 32,
    fontWeight: 'bold',
    minWidth: 50,
    textAlign: 'center',
  },
});