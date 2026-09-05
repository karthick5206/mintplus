package com.mintplus.view.Products.adapter;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

import com.bumptech.glide.Glide;
import com.mintplus.BuildConfig;
import com.mintplus.R;
import com.mintplus.data.network.response.CommonResponse;
import com.mintplus.di.listeners.onTopsellingClick;
import com.mintplus.di.utility.Utils;

import java.util.ArrayList;

public class ProductDetailAdapter extends RecyclerView.Adapter<ProductDetailAdapter.MyViewHolder> {

    private ArrayList<CommonResponse> mProductsList = new ArrayList<>();
    private int mSelectedPos = 0;
    private onTopsellingClick monTopsellingClick;

    public ProductDetailAdapter(ArrayList<CommonResponse> aProductsList, onTopsellingClick aonTopsellingClick) {
        this.mProductsList = aProductsList;
        this.monTopsellingClick = aonTopsellingClick;
    }

    @NonNull
    @Override
    public ProductDetailAdapter.MyViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View itemView = LayoutInflater.from(parent.getContext()).inflate(R.layout.allproduct_item, parent, false);
        return new ProductDetailAdapter.MyViewHolder(itemView);
    }

    @Override
    public void onBindViewHolder(@NonNull ProductDetailAdapter.MyViewHolder holder, int position) {
        if (!Utils.isEmpty(mProductsList.get(position).ImageUrl)) {
            Glide.with(holder.mProductImage.getContext()).load(BuildConfig.BASE_PRODIMAGE_URL+mProductsList.get(position).ImageUrl).into(holder.mProductImage);
        }
        if (mProductsList.get(position).isSelected) {
            holder.mProductImage.setBackground(ContextCompat.getDrawable(holder.mParenalayout.getContext(),R.drawable.img_curvered));
        } else {
            holder.mProductImage.setBackground(ContextCompat.getDrawable(holder.mParenalayout.getContext(),R.drawable.img_curvegrey));
        }
    }

    @Override
    public int getItemCount() {
        return mProductsList.size();
    }

    public class MyViewHolder extends RecyclerView.ViewHolder implements View.OnClickListener {

        private AppCompatImageView mProductImage;
        private RelativeLayout mParenalayout;

        public MyViewHolder(@NonNull View itemView) {
            super(itemView);
            mProductImage = itemView.findViewById(R.id.image);
            mParenalayout = itemView.findViewById(R.id.parentlayout);
            mParenalayout.setOnClickListener(this);
        }

        @Override
        public void onClick(View v) {
            monTopsellingClick.onTopsellingClick(getAdapterPosition(), 1, 1);
        }
    }
}