import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema(
    {
        title: {type: String, required: true, trim: true, minlength: 2, maxlength: 120},
        originalTitle: {type: String, trim: true, maxlength: 120, default: ''},
        description: {type: String, required: true, trim: true, minlength: 10, maxlength: 3000},
        genre: {type: [String], required: true, validate: [(v) => v.length > 0, 'Укажите хотя бы один жанр']},
        year: {type: Number, required: true, min: 1888, max: 2100},
        duration: {type: Number, required: true, min: 1, max: 500},
        rating: {type: Number, min: 0, max: 10, default: 7},
        ageLimit: {type: String, enum: ['0+', '6+', '12+', '16+', '18+'], default: '12+'},
        posterUrl: {type: String, trim: true, default: ''},
        trailerUrl: {type: String, trim: true, default: ''},
        cast: {type: [String], default: []},
        isActive: {type: Boolean, default: true}
    },
    {timestamps: true}
);

movieSchema.index({title: 'text', originalTitle: 'text', description: 'text'});

export default mongoose.model('Movie', movieSchema);
