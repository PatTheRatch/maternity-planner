import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import LeaveScreen from './src/screens/LeaveScreen';
import ReturnScreen from './src/screens/ReturnScreen';
import HolidayScreen from './src/screens/HolidayScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import { PlannerProvider } from './src/context/PlannerContext';

const Stack = createStackNavigator();

export default function App() {
  return (
    <PlannerProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Leave"
          screenOptions={{
            headerShown: false,
            cardStyle: { backgroundColor: '#fff' },
          }}
        >
          <Stack.Screen name="Leave" component={LeaveScreen} />
          <Stack.Screen name="Return" component={ReturnScreen} />
          <Stack.Screen name="Holiday" component={HolidayScreen} />
          <Stack.Screen name="Summary" component={SummaryScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </PlannerProvider>
  );
}