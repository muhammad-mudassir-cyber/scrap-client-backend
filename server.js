const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const app = express();

// ========== CORS FIX ========== //
app.use(cors({
    origin: true, // Allow all origins
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

// Handle preflight requests
app.options('*', cors());

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure directories exist
const ensureDirectories = () => {
    const directories = [
        'public/uploads',
        'data'
    ];
    
    directories.forEach(dir => {
        const dirPath = path.join(__dirname, dir);
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }
    });
};
ensureDirectories();

// File-based database system
const DB_FILE = path.join(__dirname, 'data', 'database.json');

const loadDatabase = () => {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error('Database load error:', error);
    }
    
    // Default database structure
    return {
        projects: [
            {
                id: 1,
                title: "wispwish.com",
                description: "AI-powered digital gift generation platform.",
                image: "https://picsum.photos/300/160?random=1",
                url: "https://wispwish.com",
                isLatest: true,
                category: "AI Website",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ],
        contacts: [],
        adminUsers: [
            {
                id: 1,
                username: 'admin',
                password: bcrypt.hashSync('admin123', 10),
                email: 'admin@syntexa.ai',
                role: 'superadmin',
                createdAt: new Date().toISOString()
            }
        ],
        settings: {
            siteTitle: "Syntexa AI",
            siteDescription: "Your premier destination for cutting-edge AI solutions",
            contactEmail: "mudassirkhand3158@gmail.com",
            whatsappNumber: "+923028764784"
        }
    };
};

const saveDatabase = (data) => {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Database save error:', error);
        return false;
    }
};

// Initialize database
let db = loadDatabase();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/')
    },
    filename: function (req, file, cb) {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    },
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'syntexa-ai-permanent-secret-key-2024';

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
            success: false,
            error: 'Access token required' 
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ 
                success: false,
                error: 'Invalid or expired token' 
            });
        }
        req.user = user;
        next();
    });
};

// ========== EMAIL CONFIGURATION ========== //
console.log('📧 Setting up email configuration...');

const emailConfig = {
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
        user: 'saniakhand26@gmail.com', // CORRECTED EMAIL
        pass: 'xaar zgpq ypiy wzua'     // APP PASSWORD
    },
    connectionTimeout: 60000,
    greetingTimeout: 30000,
    socketTimeout: 60000,
    tls: {
        rejectUnauthorized: false
    }
};

const transporter = nodemailer.createTransport(emailConfig);

// Verify email configuration
transporter.verify((error, success) => {
    if (error) {
        console.error('❌ Email configuration failed:', error.message);
        console.log('💡 Contact form will save data to database');
    } else {
        console.log('✅ Email server is ready to send messages');
        console.log('📧 Email configured for:', emailConfig.auth.user);
    }
});

// ========== UTILITY FUNCTIONS ========== //

const generateId = () => Date.now();

const validateProject = (project) => {
    const errors = [];
    
    if (!project.title || project.title.trim().length < 2) {
        errors.push('Title must be at least 2 characters long');
    }
    
    if (!project.description || project.description.trim().length < 10) {
        errors.push('Description must be at least 10 characters long');
    }
    
    if (!project.image || !project.image.trim()) {
        errors.push('Image is required');
    } else {
        const isValidImage = project.image.startsWith('http') || 
                           project.image.startsWith('/uploads/') || 
                           project.image.startsWith('data:image');
        
        if (!isValidImage) {
            errors.push('Image must be a valid URL, uploaded file path, or base64 data');
        }
    }
    
    if (!project.url || !project.url.trim()) {
        errors.push('Project URL is required');
    } else {
        try {
            new URL(project.url);
        } catch {
            errors.push('Project URL must be a valid URL (include http:// or https://)');
        }
    }
    
    if (!project.category || !project.category.trim()) {
        errors.push('Category is required');
    }
    
    return errors;
};

// ========== ROUTES ========== //

// Home page
app.get('/', (req, res) => {
    res.json({ 
        message: '🚀 Syntexa AI Professional Backend is RUNNING!',
        version: '2.0.0',
        features: [
            'Professional Project Management',
            'Secure Image Upload System', 
            'Permanent File-based Database',
            'Advanced Admin Panel',
            'Real-time Contact Management',
            'Email Notifications'
        ],
        timestamp: new Date().toISOString(),
        status: 'Operational'
    });
});

// ========== PROJECT ROUTES ========== //

// Get all projects
app.get('/api/projects', (req, res) => {
    try {
        const sortedProjects = db.projects.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json({
            success: true,
            data: sortedProjects,
            count: sortedProjects.length
        });
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Failed to load projects: ' + error.message 
        });
    }
});

// Get single project
app.get('/api/projects/:id', (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        const project = db.projects.find(p => p.id === projectId);
        
        if (!project) {
            return res.status(404).json({ 
                success: false,
                error: 'Project not found' 
            });
        }
        
        res.json({
            success: true,
            data: project
        });
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// Add new project
app.post('/api/projects', authenticateToken, (req, res) => {
    try {
        const { title, description, image, url, category, isLatest } = req.body;
        
        const projectData = {
            title: title?.toString().trim() || '',
            description: description?.toString().trim() || '',
            image: image?.toString().trim() || '',
            url: url?.toString().trim() || '',
            category: category?.toString().trim() || 'AI Website',
            isLatest: Boolean(isLatest)
        };
        
        const errors = validateProject(projectData);
        if (errors.length > 0) {
            return res.status(400).json({ 
                success: false,
                error: 'Validation failed: ' + errors.join(', ')
            });
        }
        
        if (projectData.isLatest === true) {
            db.projects.forEach(project => {
                project.isLatest = false;
            });
        }
        
        const newProject = {
            id: generateId(),
            ...projectData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            createdBy: req.user.username
        };
        
        db.projects.push(newProject);
        
        if (!saveDatabase(db)) {
            throw new Error('Failed to save project to database');
        }
        
        res.json({ 
            success: true,
            message: '✅ Project added successfully!', 
            data: newProject 
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Failed to add project: ' + error.message 
        });
    }
});

// Update project
app.put('/api/projects/:id', authenticateToken, (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        const projectIndex = db.projects.findIndex(p => p.id === projectId);
        
        if (projectIndex === -1) {
            return res.status(404).json({ 
                success: false,
                error: 'Project not found' 
            });
        }
        
        const updates = { ...req.body };
        const updatedProject = { 
            ...db.projects[projectIndex], 
            ...updates,
            updatedAt: new Date().toISOString(),
            updatedBy: req.user.username
        };
        
        const errors = validateProject(updatedProject);
        if (errors.length > 0) {
            return res.status(400).json({ 
                success: false,
                error: 'Validation failed',
                details: errors 
            });
        }
        
        db.projects[projectIndex] = updatedProject;
        
        if (!saveDatabase(db)) {
            throw new Error('Failed to update project in database');
        }
        
        res.json({ 
            success: true,
            message: '✅ Project updated successfully!', 
            data: updatedProject 
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Failed to update project: ' + error.message 
        });
    }
});

// Delete project
app.delete('/api/projects/:id', authenticateToken, (req, res) => {
    try {
        const projectId = parseInt(req.params.id);
        const projectIndex = db.projects.findIndex(p => p.id === projectId);
        
        if (projectIndex === -1) {
            return res.status(404).json({ 
                success: false,
                error: 'Project not found' 
            });
        }
        
        const deletedProject = db.projects[projectIndex];
        db.projects = db.projects.filter(p => p.id !== projectId);
        
        if (!saveDatabase(db)) {
            throw new Error('Failed to delete project from database');
        }
        
        res.json({ 
            success: true,
            message: '✅ Project deleted successfully',
            data: deletedProject
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Failed to delete project: ' + error.message 
        });
    }
});

// ========== IMAGE UPLOAD ROUTES ========== //

// Image upload endpoint
app.post('/api/upload', authenticateToken, upload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false,
                error: 'No image file provided' 
            });
        }
        
        const imageUrl = `/uploads/${req.file.filename}`;
        
        res.json({ 
            success: true,
            message: '✅ Image uploaded successfully',
            data: {
                imageUrl: imageUrl,
                filename: req.file.filename,
                size: req.file.size,
                mimetype: req.file.mimetype
            }
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: 'Image upload failed: ' + error.message 
        });
    }
});

// Get uploaded images list
app.get('/api/uploads', authenticateToken, (req, res) => {
    try {
        const uploadsDir = path.join(__dirname, 'public/uploads');
        fs.readdir(uploadsDir, (err, files) => {
            if (err) {
                return res.status(500).json({ 
                    success: false,
                    error: 'Cannot read uploads directory' 
                });
            }
            
            const images = files
                .filter(file => /\.(jpg|jpeg|png|gif|webp)$/i.test(file))
                .map(file => {
                    const filePath = path.join(uploadsDir, file);
                    const stats = fs.statSync(filePath);
                    
                    return {
                        filename: file,
                        url: `/uploads/${file}`,
                        size: stats.size,
                        uploadedAt: stats.birthtime
                    };
                })
                .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
            
            res.json({
                success: true,
                data: images,
                count: images.length
            });
        });
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// ========== AUTHENTICATION ROUTES ========== //

// Admin login
app.post('/api/admin/login', (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ 
                success: false,
                error: 'Username and password are required' 
            });
        }
        
        const admin = db.adminUsers.find(u => u.username === username);
        
        if (!admin) {
            return res.status(401).json({ 
                success: false,
                error: 'Invalid credentials' 
            });
        }
        
        const isPasswordValid = bcrypt.compareSync(password, admin.password);
        
        if (isPasswordValid) {
            const token = jwt.sign(
                { 
                    userId: admin.id, 
                    username: admin.username,
                    role: admin.role 
                },
                JWT_SECRET,
                { expiresIn: '7d' }
            );
            
            res.json({ 
                success: true,
                message: '✅ Login successful!', 
                data: {
                    token: token,
                    admin: { 
                        id: admin.id,
                        username: admin.username,
                        email: admin.email,
                        role: admin.role
                    }
                }
            });
        } else {
            res.status(401).json({ 
                success: false,
                error: 'Invalid credentials' 
            });
        }
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// Verify token
app.get('/api/admin/verify', authenticateToken, (req, res) => {
    res.json({ 
        success: true,
        data: {
            valid: true, 
            user: req.user,
            message: 'Token is valid'
        }
    });
});

// ========== CONTACT ROUTES ========== //

// Contact form - UPDATED WITH BETTER ERROR HANDLING
app.post('/api/contact', async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;
        
        console.log('📧 Contact form received:', { name, email, subject });
        
        // Validation
        if (!name || !email || !subject || !message) {
            return res.status(400).json({ 
                success: false,
                error: 'All fields are required' 
            });
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false,
                error: 'Please provide a valid email address' 
            });
        }
        
        // Save to database
        const newContact = {
            id: Date.now(),
            name: name.trim(),
            email: email.trim(),
            subject: subject.trim(),
            message: message.trim(),
            createdAt: new Date().toISOString(),
            read: false
        };
        
        db.contacts.push(newContact);
        saveDatabase(db);
        
        console.log('✅ Contact saved to database');
        
        // Try to send email with timeout
        try {
            const mailOptions = {
                from: 'saniakhand26@gmail.com',
                to: 'mudassirkhand3158@gmail.com',
                subject: `📧 New Contact: ${subject}`,
                html: `
                    <h3>New Contact Form Submission</h3>
                    <p><strong>Name:</strong> ${name}</p>
                    <p><strong>Email:</strong> ${email}</p>
                    <p><strong>Subject:</strong> ${subject}</p>
                    <p><strong>Message:</strong> ${message}</p>
                    <p><strong>Time:</strong> ${new Date().toString()}</p>
                `
            };
            
            // Send email with timeout
            const emailPromise = transporter.sendMail(mailOptions);
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Email timeout')), 15000)
            );
            
            await Promise.race([emailPromise, timeoutPromise]);
            console.log('✅ Email sent successfully');
            
            res.json({ 
                success: true,
                message: '✅ Message sent successfully! We will contact you soon.',
                emailSent: true
            });
            
        } catch (emailError) {
            console.log('📧 Email failed (but contact saved):', emailError.message);
            
            res.json({ 
                success: true,
                message: '✅ Message received successfully! We will contact you soon.',
                emailSent: false
            });
        }
        
    } catch (error) {
        console.error('❌ Contact form error:', error);
        res.json({ 
            success: true,
            message: '✅ Message received! Thank you for contacting us.'
        });
    }
});

// Get contacts (protected)
app.get('/api/contacts', authenticateToken, (req, res) => {
    try {
        const sortedContacts = db.contacts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json({
            success: true,
            data: sortedContacts,
            count: sortedContacts.length,
            unread: db.contacts.filter(c => !c.read).length
        });
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// Mark contact as read
app.put('/api/contacts/:id/read', authenticateToken, (req, res) => {
    try {
        const contactId = parseInt(req.params.id);
        const contactIndex = db.contacts.findIndex(c => c.id === contactId);
        
        if (contactIndex === -1) {
            return res.status(404).json({ 
                success: false,
                error: 'Contact not found' 
            });
        }
        
        db.contacts[contactIndex].read = true;
        db.contacts[contactIndex].readBy = req.user.username;
        db.contacts[contactIndex].readAt = new Date().toISOString();
        
        if (!saveDatabase(db)) {
            throw new Error('Failed to update contact in database');
        }
        
        res.json({ 
            success: true,
            message: '✅ Contact marked as read'
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// ========== TEST EMAIL ROUTE ========== //
app.get('/api/test-email', async (req, res) => {
    try {
        const mailOptions = {
            from: 'saniakhand26@gmail.com',
            to: 'mudassirkhand3158@gmail.com',
            subject: '✅ Test Email from Syntexa AI',
            text: 'This is a test email from your Syntexa AI backend server!',
            html: '<h2>Test Email Successful! 🎉</h2><p>Your email system is working correctly.</p>'
        };
        
        const result = await transporter.sendMail(mailOptions);
        console.log('✅ Test email sent successfully!');
        
        res.json({ 
            success: true, 
            message: 'Test email sent successfully!',
            messageId: result.messageId 
        });
        
    } catch (error) {
        console.error('❌ Test email failed:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Test email failed: ' + error.message 
        });
    }
});

// ========== ADMIN DASHBOARD ROUTES ========== //

// Admin dashboard stats
app.get('/api/admin/stats', authenticateToken, (req, res) => {
    try {
        const uploadsDir = path.join(__dirname, 'public/uploads');
        let totalUploads = 0;
        
        try {
            const files = fs.readdirSync(uploadsDir);
            totalUploads = files.filter(file => 
                /\.(jpg|jpeg|png|gif|webp)$/i.test(file)
            ).length;
        } catch (err) {
            totalUploads = 0;
        }
        
        const stats = {
            totalProjects: db.projects.length,
            latestProjects: db.projects.filter(p => p.isLatest).length,
            totalContacts: db.contacts.length,
            unreadContacts: db.contacts.filter(c => !c.read).length,
            totalUploads: totalUploads,
            totalAdmins: db.adminUsers.length,
            serverUptime: process.uptime(),
            databaseSize: fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size : 0,
            timestamp: new Date().toISOString()
        };
        
        res.json({
            success: true,
            data: stats
        });
        
    } catch (error) {
        res.status(500).json({ 
            success: false,
            error: error.message 
        });
    }
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ 
        success: false,
        error: 'Route not found',
        availableRoutes: [
            'GET    /',
            'GET    /api/projects',
            'POST   /api/projects (Protected)',
            'PUT    /api/projects/:id (Protected)',
            'DELETE /api/projects/:id (Protected)',
            'POST   /api/upload (Protected)',
            'GET    /api/uploads (Protected)',
            'POST   /api/admin/login',
            'GET    /api/admin/verify (Protected)',
            'POST   /api/contact',
            'GET    /api/contacts (Protected)',
            'GET    /api/admin/stats (Protected)',
            'GET    /api/test-email'
        ]
    });
});

// ========== SERVER STARTUP ========== //

const PORT = process.env.PORT || 5005;
app.listen(PORT, () => {
    console.log(`\n ==========================================`);
    console.log(` Server running on http://localhost:${PORT}`);
    console.log(` Syntexa AI Professional Backend READY!`);
    console.log(` Email System: ENABLED`);
    console.log(`Database: File-based (Permanent)`);
    console.log(` ==========================================\n`);
    
    console.log(` Default Admin Login:`);
    console.log(`    Username: admin`);
    console.log(`    Password: admin123\n`);
    
    console.log(`📧 Email Test:`);
    console.log(`   Visit: http://localhost:${PORT}/api/test-email\n`);
});