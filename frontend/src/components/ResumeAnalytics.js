import React, { useState, useEffect } from 'react';
import { resumeAPI } from '../services/api';

const ResumeAnalytics = ({ resumeId }) => {
  const [resume, setR