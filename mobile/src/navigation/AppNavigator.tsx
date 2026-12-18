import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { OnboardingProvider, useOnboarding } from '../context/OnboardingContext';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { CompleteProfileScreen } from '../screens/CompleteProfileScreen';
import { AccountScreen } from '../screens/onboarding/AccountScreen';
import { UserInfoScreen } from '../screens/onboarding/UserInfoScreen';
import { PreferenceScreen } from '../screens/onboarding/PreferenceScreen';
import { LocationScreen } from '../screens/onboarding/LocationScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ExploreScreen } from '../screens/ExploreScreen';
import { EventsScreen } from '../screens/EventsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { CommunityDetailScreen } from '../screens/CommunityDetailScreen';
import { CommunityEventsScreen } from '../screens/CommunityEventsScreen';
import { CreateEventScreen } from '../screens/CreateEventScreen';
import { EventDetailScreen } from '../screens/EventDetailScreen';
import { CreateOptionsScreen } from '../screens/CreateOptionsScreen';
import { CreateCommunityScreen } from '../screens/CreateCommunityScreen';
import { AllCommunitiesScreen } from '../screens/AllCommunitiesScreen';
import { MemberListScreen } from '../screens/MemberListScreen';
import { WishlistScreen } from '../screens/WishlistScreen';
import { Loading } from '../components/Loading';
import { Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadows, borderRadius, spacing } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { authApi } from '../api/auth';
import { communitiesApi } from '../api/communities';
import { eventsApi } from '../api/events';
import { toDataUri } from '../lib/images';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function HomeWrapper(props: any) {
  return (
    <HomeScreen
      onCommunityPress={(id: string) => props.navigation.navigate('CommunityDetail', { id })}
      onEventPress={(id: string) => props.navigation.navigate('EventDetail', { id })}
      onCreate={() => props.navigation.navigate('CreateOptions')}
      onProfile={() => props.navigation.navigate('Profile')}
      onViewAllCommunities={() => props.navigation.navigate('AllCommunities')}
      onViewDiscover={() => props.navigation.navigate('Explore')}
      onViewAllEvents={() => props.navigation.navigate('Events')}
    />
  );
}

function ExploreWrapper(props: any) {
  const { user } = useAuth();
  return (
    <ExploreScreen
      onCommunityPress={(id: string) => props.navigation.navigate('CommunityDetail', { id })}
      onEventPress={(id: string) => props.navigation.navigate('EventDetail', { id })}
      onCreate={() => props.navigation.navigate(user ? 'CreateOptions' : 'SignIn')}
      onViewAllCommunities={() => props.navigation.navigate('AllCommunities', { showAll: true })}
      onViewAllEvents={() => props.navigation.navigate('Events')}
    />
  );
}

function EventsWrapper(props: any) {
  return (
    <EventsScreen
      onEventPress={(id: string) => props.navigation.navigate('EventDetail', { id })}
    />
  );
}

function ProfileWrapper(props: any) {
  const { user } = useAuth();

  if (!user) {
    return (
      <WelcomeScreen
        onGetStarted={() => props.navigation.navigate('Account')}
        onSignIn={() => props.navigation.navigate('SignIn')}
      />
    );
  }

  return (
    <ProfileScreen
      onLogout={() => {}}
      onCreate={() => props.navigation.navigate('CreateOptions')}
      onMyCommunities={() => props.navigation.navigate('AllCommunities')}
      onMyEvents={() => props.navigation.navigate('Main', { screen: 'Events' })}
      onSaved={() => props.navigation.navigate('Wishlist')}
      onSettings={() => {}}
      onHelp={() => {}}
    />
  );
}

function MainTabs() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  return (
    <Tab.Navigator
      initialRouteName={user ? 'Home' : 'Explore'}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, focused, size }) => {
          let icon: any = 'home';
          if (route.name === 'Home') icon = focused ? 'home' : 'home-outline';
          if (route.name === 'Explore') icon = focused ? 'compass' : 'compass-outline';
          if (route.name === 'Events') icon = focused ? 'calendar' : 'calendar-outline';
          if (route.name === 'Profile') icon = focused ? 'person' : 'person-outline';
          return <Ionicons name={icon} size={24} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        // Flat, static bottom nav (not floating) so it never overlaps the
        // Android/iOS system navigation bar — height grows with the safe area.
        tabBarStyle: {
          position: 'relative',
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 56 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
          marginTop: 2,
        },
        headerShown: false,
        sceneStyle: { flex: 1, minHeight: 0 },
      })}
    >
      {user ? <Tab.Screen name="Home" component={HomeWrapper} /> : null}
      <Tab.Screen name="Explore" component={ExploreWrapper} />
      <Tab.Screen name="Events" component={EventsWrapper} />
      <Tab.Screen name="Profile" component={ProfileWrapper} />
    </Tab.Navigator>
  );
}

function LocationWrapper(props: any) {
  const { draft, reset } = useOnboarding();
  const { register, refresh } = useAuth();
  const [loading, setLoading] = useState(false);

  return (
    <LocationScreen
      loading={loading}
      onBack={props.navigation.goBack}
      onContinue={async (city: string) => {
        setLoading(true);
        try {
          await register({
            email: draft.email,
            password: draft.password,
            name: draft.name,
            city,
            interests: draft.interests,
          });
          if (draft.bio || draft.avatar) {
            await authApi.updateMe({
              bio: draft.bio || undefined,
              avatarUrl: draft.avatar ? toDataUri(draft.avatar) : undefined,
            });
            await refresh();
          }
          reset();
          props.navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        } catch (err: any) {
          Alert.alert('Could not create account', err.response?.data?.error || 'Something went wrong. Please try again.');
        } finally {
          setLoading(false);
        }
      }}
    />
  );
}

function MemberListWrapper(props: any) {
  const { type, id } = props.route.params;
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      if (type === 'community') {
        const { data } = await communitiesApi.members(id);
        setMembers(data.members);
      } else {
        const { data } = await eventsApi.get(id);
        setMembers(data.event.registrations || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [type, id]);

  if (loading) return <Loading message="Loading members..." />;

  const removeRegistration = (userId: string) => {
    Alert.alert('Remove attendee', 'Remove this person from the event?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await eventsApi.removeRegistration(id, userId);
            await load();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.error || 'Could not remove attendee');
          }
        },
      },
    ]);
  };

  return (
    <MemberListScreen
      title={type === 'community' ? 'Community Members' : 'Event Members'}
      members={members}
      onBack={props.navigation.goBack}
      canRemove={type === 'event'}
      onRemove={type === 'event' ? removeRegistration : undefined}
    />
  );
}

function RootStack() {
  const { user, isLoading, needsProfileCompletion } = useAuth();

  if (isLoading) return <Loading message="Starting KRIS..." />;
  if (user && needsProfileCompletion) return <CompleteProfileScreen />;

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { flex: 1, minHeight: 0, overflow: 'hidden' },
      }}
    >
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen
        name="CreateOptions"
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
        }}
      >
        {(props: any) => (
          <CreateOptionsScreen
            onClose={() => props.navigation.goBack()}
            onCreateCommunity={() => props.navigation.navigate(user ? 'CreateCommunity' : 'SignIn')}
            onCreateEvent={() => props.navigation.navigate(user ? 'CreateEvent' : 'SignIn')}
            onCreateTournament={() =>
              user
                ? props.navigation.navigate('CreateEvent', { isTournament: true })
                : props.navigation.navigate('SignIn')
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="CommunityDetail">
        {(props: any) => (
          <CommunityDetailScreen
            communityId={props.route.params.id}
            onBack={props.navigation.goBack}
            onRequireAuth={() => props.navigation.navigate('SignIn')}
            onCreateEvent={(communityId: string) =>
              user
                ? props.navigation.navigate('CreateEvent', { communityId })
                : props.navigation.navigate('SignIn')
            }
            onEventPress={(id: string) =>
              props.navigation.navigate('EventDetail', { id })
            }
            onEventsPress={(id: string) =>
              props.navigation.navigate('CommunityEvents', { id })
            }
            onMembersPress={(id: string) =>
              props.navigation.navigate('MemberList', { type: 'community', id })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="CommunityEvents">
        {(props: any) => (
          <CommunityEventsScreen
            communityId={props.route.params.id}
            onBack={props.navigation.goBack}
            onEventPress={(id: string) => props.navigation.navigate('EventDetail', { id })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="CreateCommunity">
        {(props: any) => (
          <CreateCommunityScreen
            onBack={props.navigation.goBack}
            onCreated={() => props.navigation.goBack()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="CreateEvent">
        {(props: any) => (
          <CreateEventScreen
            communityId={props.route.params?.communityId || ''}
            initialIsTournament={props.route.params?.isTournament === true}
            onBack={props.navigation.goBack}
            onCreated={props.navigation.goBack}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="EventDetail">
        {(props: any) => (
          <EventDetailScreen
            eventId={props.route.params.id}
            onBack={props.navigation.goBack}
            onRequireAuth={() => props.navigation.navigate('SignIn')}
            onCommunityPress={(id: string) =>
              props.navigation.navigate('CommunityDetail', { id })
            }
            onMembersPress={(id: string) =>
              props.navigation.navigate('MemberList', { type: 'event', id })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Wishlist">
        {(props: any) => (
          <WishlistScreen
            onBack={props.navigation.goBack}
            onCommunityPress={(id: string) => props.navigation.navigate('CommunityDetail', { id })}
            onEventPress={(id: string) => props.navigation.navigate('EventDetail', { id })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="AllCommunities">
        {(props: any) => (
          <AllCommunitiesScreen
            onBack={props.navigation.goBack}
            onCommunityPress={(id: string) =>
              props.navigation.navigate('CommunityDetail', { id })
            }
            showAll={props.route.params?.showAll === true}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="MemberList" component={MemberListWrapper} />
      <Stack.Screen name="Welcome">
        {(props: any) => (
          <WelcomeScreen
            onGetStarted={() => props.navigation.navigate('Account')}
            onSignIn={() => props.navigation.navigate('SignIn')}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="SignIn">
        {(props: any) => (
          <SignInScreen
            onBack={props.navigation.goBack}
            onGetStarted={() => props.navigation.navigate('Account')}
            onSuccess={() => {
              if (props.navigation.canGoBack()) props.navigation.goBack();
              else props.navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
            }}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Account">
        {(props: any) => <AccountScreen onContinue={() => props.navigation.navigate('UserInfo')} />}
      </Stack.Screen>
      <Stack.Screen name="UserInfo">
        {(props: any) => <UserInfoScreen onContinue={() => props.navigation.navigate('Preference')} />}
      </Stack.Screen>
      <Stack.Screen name="Preference">
        {(props: any) => (
          <PreferenceScreen
            onContinue={() => props.navigation.navigate('Location')}
            onBack={props.navigation.goBack}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Location" component={LocationWrapper} />
    </Stack.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <OnboardingProvider>
        <RootStack />
      </OnboardingProvider>
    </NavigationContainer>
  );
}
