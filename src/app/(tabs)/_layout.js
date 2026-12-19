import { Redirect, Tabs } from 'expo-router';
import { Icon } from '../../components';
import { colors } from '../../theme';
import { useApp } from '../../context/AppContext';

const tab = (name, title, icon) => ({
  name,
  options: {
    title,
    tabBarIcon: ({ color, focused }) => <Icon name={focused ? icon.replace('-outline', '') : icon} size={22} color={color} />,
    tabBarAccessibilityLabel: `${title} tab`,
  },
});

export default function TabsLayout() {
  const { user } = useApp();
  if (!user) return <Redirect href="/login" />;
  const screens = [
    tab('index', 'Home', 'home-outline'),
    tab('attendance', 'Attendance', 'calendar-outline'),
    tab('leave', 'Leave', 'document-text-outline'),
    tab('profile', 'Profile', 'person-outline'),
  ];
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: colors.card, borderTopColor: colors.border, borderTopWidth: 1,
          borderTopLeftRadius: 28, borderTopRightRadius: 28,
          shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: -3 }, elevation: 12,
        },
        tabBarItemStyle: { minHeight: 48 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {screens.map((s) => <Tabs.Screen key={s.name} {...s} />)}
    </Tabs>
  );
}
