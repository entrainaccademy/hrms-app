import { Redirect, Tabs } from 'expo-router';
import { Icon } from '../../components';
import { colors } from '../../theme';
import { useApp } from '../../context/AppContext';

const tab = (name, title, icon) => ({
  name,
  options: {
    title,
    tabBarIcon: ({ color }) => <Icon name={icon} size={24} color={color} />,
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
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, borderTopWidth: 1 },
        tabBarItemStyle: { minHeight: 48 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {screens.map((s) => <Tabs.Screen key={s.name} {...s} />)}
    </Tabs>
  );
}
