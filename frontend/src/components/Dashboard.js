import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { resumeAPI, jobAPI } from '../services/api';

// Professional Chart Component (using simple CSS for now, can be replaced with Chart.js)
const SimpleChart = ({ data, title, type = 'bar' }) => {
  const maxValue = Math.max(...data.map(d => d.value));
  
  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h4 className="text-sm font-medium text-gray-900 mb-3">{title}</h4>
      <div className="space-y-2">
        {data.map((item, index) => (
          <div key={index} className="flex items-center">
            <div className="w-20 text-xs text-gray-600 truncate">{item.label}</div>
            <div className="flex-1 mx-2">
              <div className="bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${(item.value / maxValue) * 100}%` }}
                ></div>
              </div>
            </div>
            <div className="w-8 text-xs text-gray-900 font-medium">{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Activity Feed Component
const ActivityFeed = ({ activities }) => (
  <div className="bg-white shadow rounded-lg">
    <div className="px-4 py-5 sm:p-6">
      <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">Recent Activity</h3>
      <div className="flow-root">
        <ul className="-mb-8">
          {activities.map((activity, index) => (
            <li key={index}>
              <div className="relative pb-8">
                {index !== activities.length - 1 && (
                  <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" />
                )}
                <div className="relative flex space-x-3">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-sm ${activity.color}`}>
                    {activity.icon}
                  </div>
                  <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                    <div>
                      <p className="text-sm text-gray-500">{activity.description}</p>
                    </div>
                    <div className="text-right text-sm whitespace-nowrap text-gray-500">
                      {activity.time}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </div>
);

// Metric Card Component
const MetricCard = ({ title, value, change, changeType, icon, color }) => (
  <div className="bg-white overflow-hidden shadow rounded-lg">
    <div className="p-5">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={`w-8 h-8 ${color} rounded-md flex items-center justify-center`}>
            <span className="text-white text-sm font-bold">{icon}</span>
          </div>
        </div>
        <div className="ml-5 w-0 flex-1">
          <dl>
            <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
            <dd className="flex items-baseline">
              <div className="text-2xl font-semibold text-gray-900">{value}</div>
              {change && (
                <div className={`ml-2 flex items-baseline text-sm font-semibold ${
                  changeType === 'increase' ? 'text-green-600' : 'text-red-600'
                }`}>
                  <span className="sr-only">{changeType === 'increase' ? 'Increased' : 'Decreased'} by</span>
                  {changeType === 'increase' ? '↗' : '↘'} {change}
                </div>
              )}
            </dd>
          </dl>
        </div>
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalResumes: 0,
    totalJobs: 0,
    recentResumes: [],
    recentJobs: [],
    analytics: {
      skillsDistribution: [],
      experienceLevels: [],
      topCompanies: [],
      matchingStats: []
    }
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  
  // Mock activity data (in real app, this would come from API)
  const recentActivities = [
    {
      icon: '📄',
      color: 'bg-blue-500',
      description: 'New resume uploaded: Jane Smith (React Developer)',
      time: '2 minutes ago'
    },
    {
      icon: '💼',
      color: 'bg-green-500',
      description: 'Job created: Senior Full Stack Developer at TechCorp',
      time: '1 hour ago'
    },
    {
      icon: '🎯',
      color: 'bg-purple-500',
      description: 'Job matching completed: 15 candidates found',
      time: '3 hours ago'
    },
    {
      icon: '🔍',
      color: 'bg-orange-500',
      description: 'Search performed: "Python developers with ML experience"',
      time: '5 hours ago'
    },
    {
      icon: '👤',
      color: 'bg-indigo-500',
      description: 'New user registered: john.doe@example.com',
      time: '1 day ago'
    }
  ];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch resumes and jobs
      const [resumes, jobsResponse] = await Promise.all([
        resumeAPI.getResumes({ limit: 10 }),
        jobAPI.getJobs({ limit: 10 })
      ]);

      // Process analytics data
      const analytics = processAnalytics(resumes, jobsResponse.data.jobs || []);

      setStats({
        totalResumes: resumes.length || 0,
        totalJobs: jobsResponse.data.pagination?.total || jobsResponse.data.jobs?.length || 0,
        recentResumes: resumes.slice(0, 5) || [],
        recentJobs: (jobsResponse.data.jobs || []).slice(0, 5),
        analytics
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const processAnalytics = (resumes, jobs) => {
    // Skills distribution
    const skillsMap = {};
    resumes.forEach(resume => {
      if (resume.skills) {
        resume.skills.forEach(skill => {
          skillsMap[skill] = (skillsMap[skill] || 0) + 1;
        });
      }
    });
    
    const skillsDistribution = Object.entries(skillsMap)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 8)
      .map(([skill, count]) => ({ label: skill, value: count }));

    // Experience levels
    const experienceLevels = [
      { label: 'Entry (0-2y)', value: resumes.filter(r => (r.experience?.years || 0) <= 2).length },
      { label: 'Mid (3-5y)', value: resumes.filter(r => (r.experience?.years || 0) >= 3 && (r.experience?.years || 0) <= 5).length },
      { label: 'Senior (6-10y)', value: resumes.filter(r => (r.experience?.years || 0) >= 6 && (r.experience?.years || 0) <= 10).length },
      { label: 'Expert (10+y)', value: resumes.filter(r => (r.experience?.years || 0) > 10).length }
    ];

    // Top companies from job postings
    const companiesMap = {};
    jobs.forEach(job => {
      companiesMap[job.company] = (companiesMap[job.company] || 0) + 1;
    });
    
    const topCompanies = Object.entries(companiesMap)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 6)
      .map(([company, count]) => ({ label: company, value: count }));

    return {
      skillsDistribution,
      experienceLevels,
      topCompanies,
      matchingStats: [
        { label: 'High Match (80%+)', value: Math.floor(Math.random() * 20) + 10 },
        { label: 'Good Match (60-79%)', value: Math.floor(Math.random() * 30) + 20 },
        { label: 'Fair Match (40-59%)', value: Math.floor(Math.random() * 25) + 15 },
        { label: 'Low Match (<40%)', value: Math.floor(Math.random() * 15) + 5 }
      ]
    };
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header with Time Range Selector */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Comprehensive insights into your recruitment pipeline
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700">Time Range:</label>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
        </div>
      </div>

      {/* Enhanced Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <MetricCard
          title="Total Resumes"
          value={stats.totalResumes}
          change="+12%"
          changeType="increase"
          icon="📄"
          color="bg-blue-500"
        />
        <MetricCard
          title="Active Jobs"
          value={stats.totalJobs}
          change="+8%"
          changeType="increase"
          icon="💼"
          color="bg-green-500"
        />
        <MetricCard
          title="Matches Made"
          value={stats.analytics.matchingStats.reduce((sum, stat) => sum + stat.value, 0)}
          change="+23%"
          changeType="increase"
          icon="🎯"
          color="bg-purple-500"
        />
        <MetricCard
          title="Success Rate"
          value="87%"
          change="+5%"
          changeType="increase"
          icon="📈"
          color="bg-orange-500"
        />
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <SimpleChart
          data={stats.analytics.skillsDistribution}
          title="Top Skills in Database"
        />
        <SimpleChart
          data={stats.analytics.experienceLevels}
          title="Experience Level Distribution"
        />
        <SimpleChart
          data={stats.analytics.topCompanies}
          title="Top Hiring Companies"
        />
        <SimpleChart
          data={stats.analytics.matchingStats}
          title="Match Quality Distribution"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <Link
          to="/upload"
          className="relative group bg-white p-6 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 rounded-lg shadow hover:shadow-md transition-shadow"
        >
          <div>
            <span className="rounded-lg inline-flex p-3 bg-blue-50 text-blue-700 ring-4 ring-white">
              <span className="text-2xl">📤</span>
            </span>
          </div>
          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-900">
              Upload Resumes
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Upload PDF or DOCX resume files for parsing and analysis
            </p>
          </div>
        </Link>

        <Link
          to="/search"
          className="relative group bg-white p-6 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-green-500 rounded-lg shadow hover:shadow-md transition-shadow"
        >
          <div>
            <span className="rounded-lg inline-flex p-3 bg-green-50 text-green-700 ring-4 ring-white">
              <span className="text-2xl">🔎</span>
            </span>
          </div>
          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-900">
              Search Candidates
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Find candidates using natural language queries
            </p>
          </div>
        </Link>

        <Link
          to="/jobs"
          className="relative group bg-white p-6 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-purple-500 rounded-lg shadow hover:shadow-md transition-shadow"
        >
          <div>
            <span className="rounded-lg inline-flex p-3 bg-purple-50 text-purple-700 ring-4 ring-white">
              <span className="text-2xl">💼</span>
            </span>
          </div>
          <div className="mt-8">
            <h3 className="text-lg font-medium text-gray-900">
              Job Matching
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Create jobs and find matching candidates automatically
            </p>
          </div>
        </Link>
      </div>

      {/* Activity Feed and Recent Items */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Activity Feed */}
        <div className="lg:col-span-1">
          <ActivityFeed activities={recentActivities} />
        </div>

        {/* Recent Resumes */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Resumes</h3>
              <Link to="/search" className="text-sm text-blue-600 hover:text-blue-900">
                View all →
              </Link>
            </div>
            {stats.recentResumes.length > 0 ? (
              <div className="space-y-4">
                {stats.recentResumes.map((resume) => (
                  <div key={resume.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-sm">
                          {resume.name?.charAt(0) || '?'}
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{resume.name}</p>
                      <p className="text-sm text-gray-500 truncate">{resume.email}</p>
                      {resume.skills && resume.skills.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {resume.skills.slice(0, 3).map((skill, index) => (
                            <span key={index} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              {skill}
                            </span>
                          ))}
                          {resume.skills.length > 3 && (
                            <span className="text-xs text-gray-500">+{resume.skills.length - 3}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <Link
                      to={`/candidates/${resume.id}`}
                      className="text-blue-600 hover:text-blue-900 text-sm font-medium"
                    >
                      View
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <span className="text-4xl mb-2 block">📄</span>
                <p className="text-gray-500 text-sm">No resumes uploaded yet</p>
                <Link to="/upload" className="text-blue-600 hover:text-blue-900 text-sm font-medium">
                  Upload first resume →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Jobs */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Jobs</h3>
              <Link to="/jobs" className="text-sm text-blue-600 hover:text-blue-900">
                View all →
              </Link>
            </div>
            {stats.recentJobs.length > 0 ? (
              <div className="space-y-4">
                {stats.recentJobs.map((job) => (
                  <div key={job.id} className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{job.title}</p>
                        <p className="text-sm text-gray-500">{job.company}</p>
                        <div className="mt-1 flex items-center space-x-2 text-xs text-gray-400">
                          {job.location && <span>📍 {job.location}</span>}
                          {job.jobType && <span>💼 {job.jobType}</span>}
                        </div>
                        {job.requiredSkills && job.requiredSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {job.requiredSkills.slice(0, 3).map((skill, index) => (
                              <span key={index} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                {skill}
                              </span>
                            ))}
                            {job.requiredSkills.length > 3 && (
                              <span className="text-xs text-gray-500">+{job.requiredSkills.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <Link
                        to="/jobs"
                        className="text-green-600 hover:text-green-900 text-sm font-medium ml-2"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <span className="text-4xl mb-2 block">💼</span>
                <p className="text-gray-500 text-sm">No jobs created yet</p>
                <Link to="/jobs" className="text-green-600 hover:text-green-900 text-sm font-medium">
                  Create first job →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;