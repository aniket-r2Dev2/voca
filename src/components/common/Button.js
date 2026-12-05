import React from 'react';

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  size = 'md', 
  className = '',
  disabled = false,
  ...props 
}) => {
  const baseClasses = "font-semibold rounded-lg transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
  primary: "bg-linkedin-700 text-white hover:bg-linkedin-800",
  secondary: "border border-gray-300 text-gray-700 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-slate-700 hover:bg-gray-50",
  danger: "text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950"
  };

  const sizes = {
    sm: "px-3 py-2 text-sm",
    md: "px-6 py-3",
    lg: "px-8 py-4 text-lg"
  };

  const classes = `${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`;

  return (
    <button
      className={classes}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;